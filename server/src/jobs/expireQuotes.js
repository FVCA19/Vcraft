// Hủy yêu cầu chưa từng nhận giá. Điều kiện cập nhật được kiểm tra lại khi lấy khóa.
import { notifyMany } from '../utils/notify.js';
import cron from 'node-cron';
import { prisma } from '../utils/prisma.js';

/**
 * Hủy yêu cầu hết hạn chưa có giá chào và báo cho người mua.
 * @param {Date} [now] Thời điểm xét hạn.
 * @returns {Promise<number>} Số yêu cầu đã hủy.
 */
export async function expireQuotes(now = new Date()) {
  const where = { status: 'SENT', biddingClosesAt: { lte: now }, bids: { none: {} } };
  return prisma.$transaction(async tx => {
    const rows = await tx.quoteRequest.updateManyAndReturn({
      where, data: { status: 'CANCELLED', version: { increment: 1 } },
      select: { id: true, buyerId: true, code: true },
    });
    if (!rows.length) return 0;
    await tx.quoteStatusHistory.createMany({ data: rows.map(row => ({
      quoteRequestId: row.id, fromStatus: 'SENT', toStatus: 'CANCELLED',
      note: 'Hết hạn mà chưa nhận được giá chào',
    })) });
    for (const row of rows) {
      await notifyMany([row.buyerId], 'QUOTE_CANCELLED',
        'Yêu cầu ' + row.code + ' đã hết hạn và được tự động hủy', '/bao-gia/' + row.code, tx);
    }
    return rows.length;
  });
}

/**
 * Kiểm tra báo giá mỗi 5 phút, tránh chạy chồng lần trước.
 * @returns {import('node-cron').ScheduledTask} Tác vụ có thể dừng khi tắt máy chủ.
 */
export function startExpiryJob() {
  return cron.schedule('*/5 * * * *', async () => {
    try {
      await expireQuotes();
    } catch (error) {
      console.error('Không thể xử lý báo giá hết hạn', error);
    }
  }, { noOverlap: true });
}
