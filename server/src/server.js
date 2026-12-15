// Điểm khởi động: mở cổng cho app Express trên 0.0.0.0 để điện thoại trong mạng LAN truy cập được,
// và đóng kết nối CSDL gọn gàng khi tắt server.
import { createApp } from './app.js';
import { config } from './config/index.js';
import { prisma } from './utils/prisma.js';

const app = createApp();

// 0.0.0.0 = nhận kết nối từ mọi card mạng, không chỉ localhost (demo qua wifi)
const server = app.listen(config.port, '0.0.0.0', (err) => {
  if (err) throw err;
  console.log(`vCraft đang chạy: http://localhost:${config.port}`);
  // TODO(Backend 2): in thêm địa chỉ LAN (utils/network.js) để mở trên điện thoại
});

// TODO(Backend 2): khởi động tác vụ định kỳ trong src/jobs/ (tự hủy yêu cầu báo giá hết hạn)

/**
 * Tắt server: ngừng nhận request mới, chờ request đang chạy xong rồi ngắt kết nối CSDL.
 * @param {string} signal Tên tín hiệu nhận được (SIGINT khi bấm Ctrl+C).
 * @returns {void}
 */
function shutdown(signal) {
  console.log(`Nhận ${signal}, đang tắt server...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
