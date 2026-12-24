// Sinh mật khẩu tạm khi Admin cấp hoặc cấp lại tài khoản; Admin ghi ra giấy đưa tận tay người dùng.
import { randomInt } from 'node:crypto';

// Bỏ các ký tự dễ đọc nhầm khi chép từ giấy: 0/O/o, 1/l/I
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Sinh mật khẩu tạm dạng "k7Qm-4xTp-9wRb": 12 ký tự ngẫu nhiên chia 3 nhóm cho dễ chép.
 * Dùng `crypto.randomInt` (ngẫu nhiên an toàn cho mật mã) chứ không dùng Math.random, vì Math.random
 * đoán được. Luôn có cả chữ và số để thỏa quy tắc mật khẩu chung (≥ 8 ký tự, có chữ và số).
 * @returns {string} Mật khẩu tạm.
 */
export function generateTemporaryPassword() {
  let password;
  do {
    const chars = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    password = chars.match(/.{4}/g).join('-');
  } while (!/[A-Za-z]/.test(password) || !/\d/.test(password));
  return password;
}
