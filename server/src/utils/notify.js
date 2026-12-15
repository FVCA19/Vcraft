// Hàm gửi thông báo cho người dùng: ghi vào bảng `notifications`, frontend tự lấy về mỗi 30 giây.
// Backend 2 dùng cho luồng báo giá, Backend 1 dùng cho duyệt hồ sơ nghệ nhân.
import { prisma } from './prisma.js';

/**
 * Gửi một thông báo cho một người.
 * Nếu đang ở trong transaction thì truyền `tx` làm tham số cuối, để thông báo được ghi
 * cùng lúc với thay đổi chính (transaction hỏng thì thông báo cũng không được ghi).
 * @param {number} userId Người nhận.
 * @param {'QUOTE_NEW'|'BID_RECEIVED'|'BID_ACCEPTED'|'BID_REJECTED'|'QUOTE_CANCELLED'|'QUOTE_DELIVERED'|'ACCOUNT_APPROVED'|'ACCOUNT_REJECTED'} type Loại thông báo.
 * @param {string} title Nội dung ngắn hiển thị trong danh sách (tối đa 200 ký tự).
 * @param {string|null} [link] Đường dẫn nội bộ của frontend, ví dụ `/bao-gia/BG-2026-0042`.
 * @param {import('@prisma/client').Prisma.TransactionClient} [tx=prisma] Client của transaction đang chạy.
 * @returns {Promise<object>} Bản ghi thông báo vừa tạo.
 * @throws {Error} Lỗi Prisma khi `type` không hợp lệ hoặc `userId` không tồn tại.
 * @example
 * await notify(user.id, 'ACCOUNT_APPROVED', 'Hồ sơ của bạn đã được duyệt', '/nghe-nhan');
 * // Trong transaction:
 * await prisma.$transaction(async (tx) => { ...; await notify(buyerId, 'BID_RECEIVED', '...', link, tx); });
 */
export function notify(userId, type, title, link = null, tx = prisma) {
  return tx.notification.create({ data: { userId, type, title, link } });
}

/**
 * Gửi cùng một thông báo cho nhiều người bằng một câu lệnh, ví dụ báo cho mọi xưởng cùng danh mục
 * khi có yêu cầu báo giá mới.
 * @param {number[]} userIds Danh sách người nhận (trùng lặp sẽ được bỏ).
 * @param {string} type Loại thông báo (như `notify`).
 * @param {string} title Nội dung ngắn.
 * @param {string|null} [link] Đường dẫn nội bộ của frontend.
 * @param {import('@prisma/client').Prisma.TransactionClient} [tx=prisma] Client của transaction đang chạy.
 * @returns {Promise<number>} Số thông báo đã tạo.
 * @throws {Error} Lỗi Prisma khi `type` không hợp lệ hoặc có `userId` không tồn tại.
 */
export async function notifyMany(userIds, type, title, link = null, tx = prisma) {
  const uniqueIds = [...new Set(userIds)];
  if (uniqueIds.length === 0) return 0;
  const { count } = await tx.notification.createMany({
    data: uniqueIds.map((userId) => ({ userId, type, title, link })),
  });
  return count;
}
