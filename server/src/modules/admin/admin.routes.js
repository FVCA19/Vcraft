// Route /api/admin/* (trừ báo giá): chỉ Admin gọi được.
import { Router } from 'express';
import * as controller from './admin.controller.js';
import { createArtisanSchema } from './admin.schema.js';
import { adminListQuery, createNewsSchema, updateNewsSchema } from '../news/news.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { idParams } from '../../utils/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

// POST /api/admin/artisans — Admin — Cấp tài khoản nghệ nhân kèm xưởng; trả mật khẩu tạm một lần
router.post('/artisans', validate({ body: createArtisanSchema }), controller.createArtisan);

// GET /api/admin/news — Admin — Danh sách tin mọi trạng thái; lọc status
router.get('/news', validate({ query: adminListQuery }), controller.listNews);

// POST /api/admin/news — Admin — Tạo tin
router.post('/news', validate({ body: createNewsSchema }), controller.createNews);

// PATCH /api/admin/news/:id — Admin — Sửa, đăng, ẩn tin
router.patch('/news/:id', validate({ params: idParams, body: updateNewsSchema }), controller.updateNews);

// DELETE /api/admin/news/:id — Admin — Xóa tin DRAFT (đã đăng hoặc đã ẩn thì 409 NEWS_NOT_DRAFT)
router.delete('/news/:id', validate({ params: idParams }), controller.deleteNews);

export default router;
