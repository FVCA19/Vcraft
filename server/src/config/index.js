// Đọc biến môi trường từ server/.env một lần, kiểm tra rồi xuất ra object `config` dùng chung.
// Chỗ khác trong code chỉ đọc `config`, không đọc thẳng process.env.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

dotenv.config({ path: path.join(serverRoot, '.env'), quiet: true });

/**
 * Lấy biến môi trường bắt buộc; thiếu thì dừng server ngay lúc khởi động thay vì lỗi lúc chạy.
 * @param {string} name Tên biến môi trường.
 * @returns {string} Giá trị của biến.
 * @throws {Error} Khi biến không có hoặc rỗng.
 */
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Thiếu biến môi trường ${name} trong server/.env (xem server/.env.example)`);
  }
  return value;
}

const env = process.env.NODE_ENV || 'development';

export const config = {
  env,
  isProduction: env === 'production',
  port: Number(process.env.PORT) || 3000,
  databaseUrl: required('DATABASE_URL'),
  sessionSecret: required('SESSION_SECRET'),
  // Demo qua IP trong mạng LAN dùng http, nên cookie `secure` phải tắt được
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  // Trống thì tự tìm IP LAN lúc khởi động (utils/network.js của Backend 2)
  baseUrl: process.env.BASE_URL || '',
  paths: {
    serverRoot,
    uploads: path.join(serverRoot, 'uploads'),
    clientDist: path.resolve(serverRoot, '../client/dist'),
  },
};
