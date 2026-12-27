// Nghiệp vụ thông báo trong web: xem danh sách, đếm số chưa đọc, đánh dấu đã đọc.
// Thông báo được tạo bằng utils/notify.js (báo giá mới, có giá chào, được chọn…); module này chỉ đọc và đánh dấu.
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';

const NOTIFICATION_SELECT = { id: true, type: true, title: true, link: true, readAt: true, createdAt: true };

/**
 * Danh sách thông báo của chính mình, mới nhất trước.
 * @param {number} userId Người đang đăng nhập.
 * @param {{ unreadOnly?: boolean, page: number, limit: number }} query
 * @returns {Promise<{ items: object[], total: number }>} Các Notification của trang hiện tại và tổng số.
 */
export async function listNotifications(userId, { unreadOnly, page, limit }) {
  // Luôn lọc theo userId lấy từ phiên, nên không bao giờ thấy thông báo của người khác
  const where = { userId, ...(unreadOnly && { readAt: null }) };
  const [items, total] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      select: NOTIFICATION_SELECT,
      // Thêm id để hai thông báo tạo cùng một lúc vẫn có thứ tự cố định khi chuyển trang
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
  ]);
  return { items, total };
}

/**
 * Đếm số thông báo chưa đọc. Frontend gọi mỗi 30 giây để hiện số trên chuông,
 * nên chỉ đếm (dùng index user_id, read_at), không tải nội dung.
 * @param {number} userId
 * @returns {Promise<{ count: number }>}
 */
export async function countUnread(userId) {
  const count = await prisma.notification.count({ where: { userId, readAt: null } });
  return { count };
}

/**
 * Đánh dấu một thông báo của mình là đã đọc. Đã đọc rồi thì giữ nguyên thời điểm đọc lần đầu.
 * @param {number} userId
 * @param {number} id
 * @returns {Promise<void>}
 * @throws {AppError} NOT_FOUND (404) khi không có hoặc là thông báo của người khác (không trả 403 để không lộ dữ liệu).
 */
export async function markRead(userId, id) {
  const found = await prisma.notification.findFirst({ where: { id, userId }, select: { readAt: true } });
  if (!found) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy thông báo');
  if (!found.readAt) await prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
}

/**
 * Đánh dấu tất cả thông báo chưa đọc của mình là đã đọc.
 * @param {number} userId
 * @returns {Promise<void>}
 */
export async function markAllRead(userId) {
  // Chỉ sửa dòng chưa đọc, để thông báo đã đọc trước đó giữ đúng thời điểm đọc
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
