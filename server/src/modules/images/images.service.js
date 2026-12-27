// Nghiệp vụ ảnh: kiểm tra ảnh thật, sinh 3 bản WebP (400/800/1600 px), lưu file và bản ghi `images`,
// xóa ảnh chưa dùng. Mọi chỗ cần ảnh trong hệ thống đều trỏ về bảng `images` (Đề 4.4).
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { config } from '../../config/index.js';

// Tắt bộ nhớ đệm của sharp: trên Windows nó giữ file ảnh đang mở, làm lệnh xóa file báo EBUSY
sharp.cache(false);

// Cạnh dài tối đa của từng bản. Lưới danh sách chỉ tải bản 400 px nên trang hàng trăm sản phẩm vẫn nhanh
const VARIANTS = [
  { key: 'thumbPath', suffix: 'thumb', size: 400 },
  { key: 'mediumPath', suffix: 'medium', size: 800 },
  { key: 'largePath', suffix: 'large', size: 1600 },
];

// Định dạng sharp đọc được từ nội dung file → kiểu MIME lưu vào CSDL
const FORMAT_TO_MIME = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const MIME_TO_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/**
 * Đổi bản ghi `images` sang dạng Image của hợp đồng API. Các module khác dùng lại hàm này.
 * Không trả đường dẫn ảnh gốc (ảnh gốc không phục vụ ra ngoài).
 * @param {object} image Bản ghi Prisma của bảng `images`.
 * @returns {{ id: number, thumbUrl: string, mediumUrl: string, largeUrl: string, width: number, height: number, altText: string|null }}
 */
export function toImageDto(image) {
  return {
    id: image.id,
    thumbUrl: image.thumbPath,
    mediumUrl: image.mediumPath,
    largeUrl: image.largePath,
    width: image.width,
    height: image.height,
    altText: image.altText,
  };
}

/**
 * Kiểm tra mọi ảnh định gắn vào xưởng, chứng nhận, sản phẩm… đều do chính người đang đăng nhập tải lên
 * (schema: "ảnh chỉ được gắn khi images.uploader_id là người đang đăng nhập"). Nhờ vậy không ai lấy
 * được ảnh của xưởng khác bằng cách đoán id. Các module khác dùng lại hàm này.
 * @param {object} db `prisma` hoặc `tx` trong transaction.
 * @param {number} userId Người đang đăng nhập.
 * @param {number[]} imageIds Các id ảnh, không trùng nhau.
 * @param {string} field Tên ô trong body, để báo lỗi đúng chỗ (ví dụ "imageIds", "coverImageId").
 * @returns {Promise<void>}
 * @throws {AppError} VALIDATION_FAILED (400) khi có ảnh không tồn tại hoặc của người khác.
 */
export async function assertOwnImages(db, userId, imageIds, field) {
  if (imageIds.length === 0) return;
  const count = await db.image.count({ where: { id: { in: imageIds }, uploaderId: userId } });
  if (count !== imageIds.length) {
    throw new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', {
      details: [{ field, message: 'Có ảnh không tồn tại hoặc không phải ảnh bạn tải lên' }],
    });
  }
}

/**
 * Đổi đường dẫn lưu trong CSDL (`/uploads/2026/12/x_thumb.webp`) sang đường dẫn file trên đĩa.
 * @param {string} urlPath Đường dẫn tương đối bắt đầu bằng /uploads/.
 * @returns {string} Đường dẫn tuyệt đối trong thư mục server/uploads.
 */
function toDiskPath(urlPath) {
  return path.join(config.paths.uploads, urlPath.replace(/^\/uploads\//, ''));
}

/**
 * Đọc thông tin ảnh từ nội dung file. Không tin kiểu file trình duyệt khai báo,
 * vì đổi đuôi một file PDF thành .jpg là qua được bước lọc của multer.
 * @param {Buffer} buffer Nội dung file.
 * @returns {Promise<{ mimeType: string, width: number, height: number }>}
 * @throws {AppError} IMAGE_TYPE_NOT_ALLOWED (415) khi nội dung không phải JPEG, PNG, WebP.
 */
async function inspectImage(buffer) {
  let meta;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    meta = null;
  }
  const mimeType = FORMAT_TO_MIME[meta?.format];
  if (!mimeType) {
    throw new AppError('IMAGE_TYPE_NOT_ALLOWED', 415, 'Chỉ nhận ảnh JPEG, PNG hoặc WebP');
  }
  // Ảnh chụp điện thoại hay lưu xoay ngang kèm cờ EXIF; cờ 5–8 nghĩa là phải xoay 90°, nên đổi chiều rộng/cao
  const rotated = meta.orientation >= 5;
  return {
    mimeType,
    width: rotated ? meta.height : meta.width,
    height: rotated ? meta.width : meta.height,
  };
}

/**
 * Ghi ảnh gốc và 3 bản WebP ra đĩa.
 * @param {Buffer} buffer Nội dung ảnh gốc.
 * @param {string} mimeType Kiểu ảnh gốc.
 * @returns {Promise<{ originalPath: string, thumbPath: string, mediumPath: string, largePath: string }>}
 *   Đường dẫn tương đối (/uploads/...), không chứa IP, để đổi mạng không hỏng ảnh.
 */
async function writeImageFiles(buffer, mimeType) {
  const now = new Date();
  const subDir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  // Tên ngẫu nhiên: không đoán được ảnh của người khác, không trùng nhau, không lộ tên file gốc
  const name = crypto.randomBytes(8).toString('hex');

  const paths = {
    // Ảnh gốc để riêng trong original/, app.js chặn không cho tải trực tiếp
    originalPath: `/uploads/original/${subDir}/${name}.${MIME_TO_EXT[mimeType]}`,
  };
  for (const v of VARIANTS) {
    paths[v.key] = `/uploads/${subDir}/${name}_${v.suffix}.webp`;
  }

  await fs.mkdir(path.dirname(toDiskPath(paths.originalPath)), { recursive: true });
  await fs.mkdir(path.dirname(toDiskPath(paths.thumbPath)), { recursive: true });
  await fs.writeFile(toDiskPath(paths.originalPath), buffer);

  await Promise.all(
    VARIANTS.map((v) =>
      sharp(buffer)
        .rotate() // xoay theo EXIF rồi bỏ EXIF (bỏ luôn tọa độ GPS trong ảnh chụp)
        .resize({ width: v.size, height: v.size, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(toDiskPath(paths[v.key])),
    ),
  );
  return paths;
}

/**
 * Xóa các file của một ảnh trên đĩa; file nào không còn thì bỏ qua.
 * @param {{ originalPath: string, thumbPath: string, mediumPath: string, largePath: string }} paths
 * @returns {Promise<void>}
 */
async function removeImageFiles(paths) {
  await Promise.all(
    [paths.originalPath, paths.thumbPath, paths.mediumPath, paths.largePath].map((p) =>
      fs.rm(toDiskPath(p), { force: true }),
    ),
  );
}

/**
 * Lưu 1–10 ảnh: kiểm tra hết các ảnh trước, rồi mới ghi file và bản ghi.
 * Một ảnh hỏng thì cả lần tải bị từ chối, không để lại file rác.
 * @param {number} uploaderId Người đang đăng nhập.
 * @param {Array<{ buffer: Buffer, size: number }>} files File từ multer (`req.files`).
 * @returns {Promise<Array<object>>} Danh sách Image theo hợp đồng API, đúng thứ tự gửi lên.
 * @throws {AppError} IMAGE_TYPE_NOT_ALLOWED (415) khi có file không phải ảnh hợp lệ.
 */
export async function uploadImages(uploaderId, files) {
  const inspected = [];
  for (const file of files) {
    inspected.push({ file, info: await inspectImage(file.buffer) });
  }

  const written = [];
  try {
    for (const { file, info } of inspected) {
      written.push({ file, info, paths: await writeImageFiles(file.buffer, info.mimeType) });
    }
    // Một transaction: hoặc lưu đủ mọi bản ghi, hoặc không lưu bản nào
    const images = await prisma.$transaction(
      written.map(({ file, info, paths }) =>
        prisma.image.create({
          data: {
            uploaderId,
            ...paths,
            width: info.width,
            height: info.height,
            mimeType: info.mimeType,
            sizeBytes: file.size,
          },
        }),
      ),
    );
    return images.map(toImageDto);
  } catch (err) {
    await Promise.all(written.map((w) => removeImageFiles(w.paths)));
    throw err;
  }
}

/**
 * Xóa một ảnh do chính mình tải lên và chưa được gắn vào đâu.
 * Phải tự kiểm tra trước, vì các bảng nối (product_images, milestone_images, quote_request_images)
 * dùng ON DELETE CASCADE: không kiểm tra thì xóa ảnh sẽ lặng lẽ gỡ ảnh khỏi sản phẩm, mốc nhật ký.
 * @param {number} uploaderId Người đang đăng nhập.
 * @param {number} imageId Ảnh cần xóa.
 * @returns {Promise<void>}
 * @throws {AppError} NOT_FOUND (404) khi ảnh không tồn tại hoặc của người khác;
 *   IMAGE_IN_USE (409) khi ảnh đang được dùng.
 */
export async function deleteImage(uploaderId, imageId) {
  const image = await prisma.image.findFirst({
    where: { id: imageId, uploaderId },
    include: {
      _count: {
        select: {
          userAvatars: true,
          workshopCovers: true,
          workshopImages: true,
          certificates: true,
          productCovers: true,
          productImages: true,
          batchCovers: true,
          milestoneImages: true,
          quoteRequestImages: true,
          newsCovers: true,
        },
      },
    },
  });
  // Ảnh của người khác trả 404 như ảnh không tồn tại, để không lộ ảnh nào có thật
  if (!image) {
    throw new AppError('NOT_FOUND', 404, 'Không tìm thấy ảnh');
  }
  const usageCount = Object.values(image._count).reduce((sum, n) => sum + n, 0);
  if (usageCount > 0) {
    throw new AppError('IMAGE_IN_USE', 409, 'Ảnh đang được dùng, hãy gỡ ảnh ra trước khi xóa');
  }

  await prisma.image.delete({ where: { id: imageId } });
  // Bản ghi đã xóa thì ảnh coi như đã xóa; file sót lại trên đĩa không ảnh hưởng người dùng, chỉ ghi log
  await removeImageFiles(image).catch((err) => {
    console.warn(`Không xóa được file của ảnh ${imageId}:`, err.message);
  });
}
