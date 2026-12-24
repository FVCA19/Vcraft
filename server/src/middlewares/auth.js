// Các middleware kiểm tra quyền mà mọi API cần đăng nhập đều gắn vào:
// requireAuth (đã đăng nhập, đã đổi mật khẩu tạm), requireAuthAllowTempPassword (đã đăng nhập, cho phép
// còn mật khẩu tạm), requireRole (đúng vai trò), requireActiveArtisan (nghệ nhân có xưởng).
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

/**
 * Đọc người đang đăng nhập từ CSDL và gắn vào `req.user = { id, role, status, mustChangePassword }`.
 * Đọc lại mỗi request (không tin hẳn vào phiên) để tài khoản vừa bị khóa hoặc bị xóa mất quyền ngay,
 * kể cả khi phiên cũ còn sót.
 * @param {import('express').Request} req
 * @returns {Promise<void>}
 * @throws {AppError} UNAUTHENTICATED (401) khi chưa đăng nhập, phiên hết hạn hoặc tài khoản đã bị khóa.
 */
async function loadUser(req) {
  const userId = req.session?.userId;
  if (!userId) {
    throw new AppError('UNAUTHENTICATED', 401, 'Bạn cần đăng nhập');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true, mustChangePassword: true },
  });
  if (!user || user.status === 'LOCKED') {
    await new Promise((resolve) => req.session.destroy(() => resolve()));
    throw new AppError('UNAUTHENTICATED', 401, 'Phiên đăng nhập không còn hiệu lực');
  }

  req.user = user;
}

/**
 * Yêu cầu đã đăng nhập và không còn dùng mật khẩu tạm. Đây là middleware mặc định cho mọi API cần đăng nhập.
 * Mật khẩu tạm do Admin cấp đã qua tay người khác (ghi trên giấy), nên phải đổi trước khi làm gì khác (tiêu chí 7).
 * Chặn ở máy chủ chứ không chỉ ẩn trên giao diện, để gọi thẳng API bằng Postman cũng bị chặn.
 * @type {import('express').RequestHandler}
 * @throws {AppError} UNAUTHENTICATED (401) như loadUser;
 *   PASSWORD_CHANGE_REQUIRED (403) khi tài khoản còn dùng mật khẩu tạm.
 */
export async function requireAuth(req, _res, next) {
  await loadUser(req);
  if (req.user.mustChangePassword) {
    throw new AppError('PASSWORD_CHANGE_REQUIRED', 403, 'Bạn cần đổi mật khẩu tạm trước khi tiếp tục');
  }
  next();
}

/**
 * Như requireAuth nhưng cho phép tài khoản còn mật khẩu tạm.
 * Chỉ gắn cho 3 API mà người dùng cần để đổi mật khẩu: GET /api/auth/me, POST /api/auth/logout,
 * POST /api/me/password. Mọi API khác dùng requireAuth nên mặc định đều bị chặn.
 * @type {import('express').RequestHandler}
 * @throws {AppError} UNAUTHENTICATED (401) như loadUser.
 */
export async function requireAuthAllowTempPassword(req, _res, next) {
  await loadUser(req);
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
 * Yêu cầu nghệ nhân có xưởng. Tài khoản nghệ nhân do Admin cấp kèm xưởng (Đề 3: Admin kiểm duyệt
 * và cấp tài khoản), nên nghệ nhân nào cũng có đúng một xưởng; tài khoản bị khóa đã bị requireAuth chặn.
 * Gắn sau requireAuth. Thành công thì gắn thêm `req.user.workshopId` để service khỏi tìm lại.
 * @type {import('express').RequestHandler}
 * @throws {AppError} UNAUTHENTICATED (401) nếu quên requireAuth; FORBIDDEN (403) khi không phải nghệ nhân
 *   hoặc (dữ liệu lỗi) nghệ nhân chưa có xưởng.
 */
export async function requireActiveArtisan(req, _res, next) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Bạn cần đăng nhập');
  }
  if (req.user.role !== 'ARTISAN') {
    throw new AppError('FORBIDDEN', 403, 'Chức năng chỉ dành cho nghệ nhân');
  }

  const workshop = await prisma.workshop.findUnique({
    where: { ownerId: req.user.id },
    select: { id: true },
  });
  if (!workshop) {
    throw new AppError('FORBIDDEN', 403, 'Tài khoản nghệ nhân chưa có xưởng, vui lòng liên hệ Ban quản lý');
  }

  req.user.workshopId = workshop.id;
  next();
}
