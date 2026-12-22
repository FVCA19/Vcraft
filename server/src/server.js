// Điểm khởi động: mở cổng cho app Express trên 0.0.0.0 để điện thoại trong mạng LAN truy cập được,
// và đóng kết nối CSDL gọn gàng khi tắt server.
import { lanUrl, baseUrl } from './utils/network.js';
import { startExpiryJob } from './jobs/expireQuotes.js';
import { createApp } from './app.js';
import { config } from './config/index.js';
import { prisma } from './utils/prisma.js';

const app = createApp();

// 0.0.0.0 = nhận kết nối từ mọi card mạng, không chỉ localhost (demo qua wifi)
const server = app.listen(config.port, '0.0.0.0', (err) => {
  if (err) throw err;
  console.log(`vCraft đang chạy: http://localhost:${config.port}`);
  console.log(lanUrl ? 'LAN: ' + lanUrl : 'Không tìm thấy địa chỉ LAN');
  console.log('Địa chỉ gốc của QR: ' + baseUrl);
});

const expiryJob = startExpiryJob();

/**
 * Tắt server: ngừng nhận request mới, chờ request đang chạy xong rồi ngắt kết nối CSDL.
 * @param {string} signal Tên tín hiệu nhận được (SIGINT khi bấm Ctrl+C).
 * @returns {void}
 */
function shutdown(signal) {
  console.log(`Nhận ${signal}, đang tắt server...`);
  expiryJob.stop();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
