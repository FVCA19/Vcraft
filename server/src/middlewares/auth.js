// Ba middleware kiểm tra quyền mà mọi API cần đăng nhập đều gắn vào:
// requireAuth (đã đăng nhập), requireRole (đúng vai trò), requireActiveArtisan (nghệ nhân đã được duyệt).
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

/**
 * Yêu cầu đã đăng nhập. Đọc lại người dùng từ CSDL mỗi request (không tin hẳn vào phiên)
 * để tài khoản vừa bị khóa hoặc bị xóa mất quyền ngay, kể cả khi phiên cũ còn sót.
 * Thành công thì gắn `req.user = { id, role, status }`.
 * @type {import('express').RequestHandler}
 * @throws {AppError} UNAUTHENTICATED (401) khi chưa đăng nhập, phiên hết hạn hoặc tài khoản đã bị khóa.
 */
export async function requireAuth(req, _res, next) {
  const userId = req.session?.userId;
  if (!userId) {
    throw new AppError('UNAUTHENTICATED', 401, 'Bạn cần đăng nhập');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });
  if (!user || user.status === 'LOCKED') {
    await new Promise((resolve) => req.session.destroy(() => resolve()));
    throw new AppError('UNAUTHENTICATED', 401, 'Phiên đăng nhập không còn hiệu lực');
  }

  req.user = user;
  next();
}

/**
 * Yêu cầu vai trò nằm trong danh sách cho phép. Gắn sau requireAuth.
 * @param {...('ADMIN'|'ARTISAN'|'BUYER')} roles Các vai trò được gọi API.
 * @returns {import('express').RequestHandler}
 * @throws {AppError} UNAUTHENTICATED (401) nếu quên gắn requireAuth trước; FORBIDDEN (403) khi sai vai trò.
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AppError('UNAUTHENTICATED', 401, 'Bạn cần đăng nhập');
    }
    if (!roles.includes(req.user.role)) {
      throw new AppError('FORBIDDEN', 403, 'Bạn không có quyền dùng chức năng này');
    }
    next();
  };
}

/**
 * Yêu cầu nghệ nhân đã được Admin duyệt (Đề 3: Admin kiểm duyệt, tránh hàng nhái trà trộn).
 * Gắn sau requireAuth. Thành công thì gắn thêm `req.user.workshopId` để service khỏi tìm lại.
 * Nghệ nhân PENDING/REJECTED chỉ dùng được /api/artisan/application và POST /api/images.
 * @type {import('express').RequestHandler}
 * @throws {AppError} UNAUTHENTICATED (401) nếu quên requireAuth; FORBIDDEN (403) khi không phải nghệ nhân;
 *   ACCOUNT_PENDING (403) khi nghệ nhân chưa được duyệt.
 */
export async function requireActiveArtisan(req, _res, next) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Bạn cần đăng nhập');
  }
  if (req.user.role !== 'ARTISAN') {
    throw new AppError('FORBIDDEN', 403, 'Chức năng chỉ dành cho nghệ nhân');
  }

  const workshop = req.user.status === 'ACTIVE'
    ? await prisma.workshop.findUnique({ where: { ownerId: req.user.id }, select: { id: true } })
    : null;
  if (!workshop) {
    throw new AppError('ACCOUNT_PENDING', 403, 'Tài khoản nghệ nhân đang chờ Admin duyệt');
  }

  req.user.workshopId = workshop.id;
  next();
}
