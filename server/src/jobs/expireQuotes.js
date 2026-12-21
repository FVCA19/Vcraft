// Hủy yêu cầu chưa từng nhận giá. Điều kiện cập nhật được kiểm tra lại khi lấy khóa.
import cron from 'node-cron';
import { prisma } from '../utils/prisma.js';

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
    await tx.notification.createMany({ data: rows.map(row => ({
      userId: row.buyerId, type: 'QUOTE_CANCELLED', link: '/bao-gia/' + row.code,
      title: 'Yêu cầu ' + row.code + ' đã hết hạn và được tự động hủy',
    })) });
    return rows.length;
  });
}

export function startExpiryJob() {
  return cron.schedule('*/5 * * * *', async () => {
    try {
      await expireQuotes();
    } catch (error) {
      console.error('Không thể xử lý báo giá hết hạn', error);
    }
  }, { noOverlap: true });
}
