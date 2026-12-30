// Tạo ứng dụng Express: middleware chung, các nhóm route /api, ảnh /uploads,
// bản build frontend và history fallback. Tách khỏi server.js để test gọi được mà không mở cổng.
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from './config/index.js';
import { createSessionMiddleware } from './config/session.js';
import { apiNotFound, errorHandler } from './middlewares/errorHandler.js';
import { publicBatches, artisanBatches, landing } from './modules/batches/batches.routes.js';
import quoteRoutes, { artisanQuotes, adminQuotes } from './modules/quotes/quotes.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import meRoutes from './modules/me/me.routes.js';
import imagesRoutes from './modules/images/images.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import categoriesRoutes from './modules/categories/categories.routes.js';
import workshopsRoutes, { artisanWorkshop } from './modules/workshops/workshops.routes.js';
import certificatesRoutes from './modules/certificates/certificates.routes.js';
import { publicProducts, artisanProducts } from './modules/products/products.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import newsRoutes from './modules/news/news.routes.js';

/**
 * Dựng app Express với đầy đủ middleware và route.
 * @returns {import('express').Express}
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by'); // không để lộ server dùng Express
  app.use(express.json({ limit: '1mb' }));

  // Phiên chỉ cần cho /api; ảnh và file giao diện không cần nên không phải đọc CSDL mỗi lần tải
  app.use('/api', createSessionMiddleware());

  // Ảnh đã resize; đường dẫn lưu tương đối (/uploads/...) nên đổi IP không làm hỏng ảnh.
  // Ảnh gốc (có thể rất nặng, còn thông tin EXIF như tọa độ GPS) không cho tải trực tiếp.
  const notFound = (_req, res) => res.status(404).end();
  app.use('/uploads/original', notFound);
  // Tên file ảnh là chuỗi ngẫu nhiên và không bao giờ bị ghi đè, nên cho trình duyệt nhớ lâu (Đề 4.4)
  app.use('/uploads', express.static(config.paths.uploads, { maxAge: '30d', immutable: true }));
  app.use('/uploads', notFound); // ảnh không tồn tại: 404, không trả index.html

  // ----- Các nhóm route /api (route cố định khai báo trước route có tham số) -----
  app.use('/api/auth', authRoutes);
  app.use('/api/me', meRoutes);
  app.use('/api/images', imagesRoutes);
  app.use('/api/artisan/quotes', artisanQuotes);
  app.use('/api/admin/quotes', adminQuotes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/workshops', workshopsRoutes);
  app.use('/api/artisan/workshop', artisanWorkshop);
  app.use('/api/artisan/certificates', certificatesRoutes);
  app.use('/api/products', publicProducts);
  app.use('/api/artisan/products', artisanProducts);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/news', newsRoutes);
  app.use('/api/batches', publicBatches);
  app.use('/api/artisan/batches', artisanBatches);
  app.use('/api/quotes', quoteRoutes);
  app.get('/lo/:code', landing);

  // Request /api không khớp route nào: trả 404 JSON, không rơi xuống history fallback
  app.use('/api', apiNotFound);

  // Bản build frontend + history fallback: mọi đường dẫn không phải /api trả index.html
  // để React Router tự xử lý (/san-pham/..., /lo/...). Khi dev, frontend chạy bằng Vite nên chưa có dist.
  const indexHtml = path.join(config.paths.clientDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(config.paths.clientDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.sendFile(indexHtml);
    });
  }

  app.use(errorHandler);
  return app;
}
