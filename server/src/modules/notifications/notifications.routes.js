// Route /api/notifications: mọi vai trò đã đăng nhập, chỉ thao tác trên thông báo của chính mình.
import { Router } from 'express';
import * as controller from './notifications.controller.js';
import { listNotificationsQuery } from './notifications.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { idParams } from '../../utils/schemas.js';

const router = Router();

router.use(requireAuth);

// GET /api/notifications — Đăng nhập — Thông báo của mình, mới nhất trước; unreadOnly=true
router.get('/', validate({ query: listNotificationsQuery }), controller.list);

// Route cố định khai báo trước /:id/read (quy ước của hợp đồng API)
// GET /api/notifications/unread-count — Đăng nhập — Số thông báo chưa đọc
router.get('/unread-count', controller.unreadCount);

// POST /api/notifications/read-all — Đăng nhập — Đánh dấu tất cả đã đọc
router.post('/read-all', controller.readAll);

// POST /api/notifications/:id/read — Đăng nhập — Đánh dấu đã đọc
router.post('/:id/read', validate({ params: idParams }), controller.read);

export default router;
