// Cấu hình phiên đăng nhập: express-session lưu phiên vào bảng `session` qua Prisma,
// trình duyệt chỉ giữ cookie `vcraft.sid` chứa mã phiên đã ký.
import session from 'express-session';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';
import { prisma } from '../utils/prisma.js';
import { config } from './index.js';

export const SESSION_COOKIE_NAME = 'vcraft.sid';

// Dùng chung cho lúc đặt cookie và lúc xóa cookie khi đăng xuất (phải khớp thì trình duyệt mới xóa)
export const sessionCookieOptions = {
  httpOnly: true, // JavaScript trên trang không đọc được cookie, giảm hậu quả nếu bị XSS
  sameSite: 'lax', // trang web khác không gửi kèm cookie trong request POST, chống CSRF
  secure: config.cookieSecure, // demo qua http trong LAN thì phải tắt
  path: '/',
};

/**
 * Tạo middleware express-session dùng bảng `session` trong CSDL.
 * @returns {import('express').RequestHandler}
 */
export function createSessionMiddleware() {
  return session({
    name: SESSION_COOKIE_NAME,
    secret: config.sessionSecret,
    resave: false, // không ghi lại phiên nếu không đổi gì
    saveUninitialized: false, // chỉ tạo phiên khi đăng nhập, khách vãng lai không sinh dòng rác
    cookie: { ...sessionCookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 }, // 7 ngày
    store: new PrismaSessionStore(prisma, {
      checkPeriod: 10 * 60 * 1000, // 10 phút dọn phiên hết hạn một lần
      dbRecordIdIsSessionId: true, // cột id = mã phiên, không sinh id riêng
      logger: false,
    }),
  });
}
