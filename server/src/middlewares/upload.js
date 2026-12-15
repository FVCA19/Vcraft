// Middleware nhận ảnh gửi lên dạng multipart/form-data (thư viện multer) và đổi lỗi của multer
// sang mã lỗi của hợp đồng API (IMAGE_TOO_LARGE, IMAGE_TYPE_NOT_ALLOWED, VALIDATION_FAILED).
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB mỗi file
export const MAX_IMAGE_COUNT = 10;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Giữ file trong RAM (buffer) thay vì ghi ra đĩa: service còn phải kiểm tra và resize bằng sharp,
// file hợp lệ mới được ghi. Tối đa 10 × 10 MB nên vẫn an toàn cho máy demo.
const multerInstance = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE, files: MAX_IMAGE_COUNT },
  fileFilter(_req, file, cb) {
    // Lọc sớm theo kiểu file trình duyệt khai báo; service sẽ kiểm tra lại nội dung thật bằng sharp
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return cb(new AppError('IMAGE_TYPE_NOT_ALLOWED', 415, 'Chỉ nhận ảnh JPEG, PNG hoặc WebP'));
    }
    cb(null, true);
  },
});

/**
 * Đổi lỗi của multer sang AppError.
 * @param {Error} err Lỗi multer trả về.
 * @returns {Error} AppError tương ứng, hoặc chính lỗi đó nếu không nhận ra.
 */
function toAppError(err) {
  if (!(err instanceof multer.MulterError)) return err;
  switch (err.code) {
    case 'LIMIT_FILE_SIZE':
      return new AppError('IMAGE_TOO_LARGE', 413, 'Mỗi ảnh tối đa 10 MB');
    case 'LIMIT_FILE_COUNT':
    case 'LIMIT_UNEXPECTED_FILE':
      return new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', {
        details: [{ field: 'files', message: `Gửi 1–${MAX_IMAGE_COUNT} ảnh trong trường "files"` }],
      });
    default:
      return new AppError('VALIDATION_FAILED', 400, 'Dữ liệu tải lên không hợp lệ');
  }
}

/**
 * Tạo middleware nhận nhiều ảnh trong một trường của form. Kết quả nằm ở `req.files`
 * (mảng, mỗi phần tử có `buffer`, `mimetype`, `size`, `originalname`).
 * @param {string} [field='files'] Tên trường trong form-data.
 * @returns {import('express').RequestHandler}
 * @throws {AppError} IMAGE_TOO_LARGE (413), IMAGE_TYPE_NOT_ALLOWED (415), VALIDATION_FAILED (400).
 */
export function uploadImages(field = 'files') {
  const handler = multerInstance.array(field, MAX_IMAGE_COUNT);
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (err) return next(toAppError(err));
      if (!req.files || req.files.length === 0) {
        return next(new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', {
          details: [{ field, message: 'Chọn ít nhất một ảnh' }],
        }));
      }
      next();
    });
  };
}
