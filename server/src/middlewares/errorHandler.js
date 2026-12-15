// Xử lý lỗi chung: mọi lỗi (AppError, JSON hỏng, lỗi Prisma, lỗi lạ) đều trả về
// một dạng { error: { code, message, details? } } như docs/api-contract.md.
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/index.js';

/**
 * Bắt mọi request /api không khớp route nào, trả 404 dạng JSON (không trả trang HTML).
 * @type {import('express').RequestHandler}
 * @throws {AppError} NOT_FOUND (404).
 */
export function apiNotFound(req) {
  throw new AppError('NOT_FOUND', 404, `Không có API ${req.method} ${req.originalUrl}`);
}

/**
 * Đổi các lỗi không phải AppError về AppError tương ứng; lỗi không nhận ra thì trả null.
 * @param {Error} err
 * @returns {AppError | null}
 */
function toAppError(err) {
  if (err instanceof AppError) return err;

  // Lỗi của express.json(): body không phải JSON hợp lệ hoặc quá lớn
  if (err.type === 'entity.parse.failed') {
    return new AppError('VALIDATION_FAILED', 400, 'Body không phải JSON hợp lệ');
  }
  if (err.type === 'entity.too.large') {
    return new AppError('VALIDATION_FAILED', 400, 'Dữ liệu gửi lên quá lớn');
  }

  // P2025: bản ghi cần sửa/xóa không tồn tại
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    return new AppError('NOT_FOUND', 404, 'Không tìm thấy dữ liệu');
  }
  return null;
}

/**
 * Error handler cuối cùng của Express (phải đủ 4 tham số để Express nhận ra).
 * Express 5 tự chuyển lỗi của hàm async tới đây, controller không cần try/catch.
 * @type {import('express').ErrorRequestHandler}
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const appError = toAppError(err);
  if (appError) {
    return res.status(appError.httpStatus).json({
      error: { code: appError.code, message: appError.message, ...appError.extra },
    });
  }

  // Lỗi lập trình hoặc lỗi hệ thống: ghi log đầy đủ, nhưng không lộ chi tiết ra ngoài khi chạy thật
  console.error(err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: config.isProduction ? 'Lỗi máy chủ, vui lòng thử lại sau' : err.message,
    },
  });
}
