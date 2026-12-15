// Hàm bắt đầu, kết thúc phiên và xóa phiên của một người dùng (dùng cho đổi mật khẩu, Admin khóa tài khoản).
// express-session dùng callback nên bọc lại thành Promise để dùng được await.
import { prisma } from './prisma.js';
import { SESSION_COOKIE_NAME, sessionCookieOptions } from '../config/session.js';

/**
 * Bắt đầu phiên mới cho người vừa đăng nhập hoặc đăng ký.
 * Gọi regenerate() để đổi mã phiên, chống session fixation (kẻ gian cài sẵn mã phiên cho nạn nhân).
 * @param {import('express').Request} req
 * @param {{ id: number, role: string }} user Người dùng vừa xác thực.
 * @returns {Promise<void>}
 * @throws {Error} Khi không ghi được phiên vào CSDL.
 */
export async function startSession(req, user) {
  await new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
  req.session.userId = user.id;
  req.session.role = user.role;
  await new Promise((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
}

/**
 * Kết thúc phiên hiện tại: xóa dòng trong bảng `session` và xóa cookie ở trình duyệt.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 * @throws {Error} Khi không xóa được phiên trong CSDL.
 */
export async function endSession(req, res) {
  await new Promise((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()));
  });
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);
}

/**
 * Xóa mọi phiên của một người dùng, trừ phiên `exceptSid` (nếu có).
 * Bảng `session` lưu userId trong chuỗi JSON nên đọc ra rồi lọc bằng JavaScript;
 * cách này chậm hơn truy vấn JSON của PostgreSQL nhưng chạy được trên mọi CSDL (tiêu chí 9).
 * @param {number} userId Người cần xóa phiên.
 * @param {string} [exceptSid] Mã phiên được giữ lại (phiên đang dùng để đổi mật khẩu).
 * @returns {Promise<number>} Số phiên đã xóa.
 */
export async function destroyUserSessions(userId, exceptSid) {
  const sessions = await prisma.session.findMany({ select: { sid: true, data: true } });
  const sids = sessions
    .filter((s) => s.sid !== exceptSid && JSON.parse(s.data).userId === userId)
    .map((s) => s.sid);
  if (sids.length === 0) return 0;
  const { count } = await prisma.session.deleteMany({ where: { sid: { in: sids } } });
  return count;
}
