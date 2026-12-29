// Route /api/admin/* (trừ báo giá): chỉ Admin gọi được.
import { Router } from 'express';
import * as controller from './admin.controller.js';
import { createArtisanSchema, listUsersQuery, updateUserStatusSchema } from './admin.schema.js';
import { adminListQuery, createNewsSchema, updateNewsSchema } from '../news/news.schema.js';
import { createCategorySchema, updateCategorySchema } from '../categories/categories.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { idParams } from '../../utils/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

// POST /api/admin/artisans — Admin — Cấp tài khoản nghệ nhân kèm xưởng; trả mật khẩu tạm một lần
router.post('/artisans', validate({ body: createArtisanSchema }), controller.createArtisan);

// GET /api/admin/stats — Admin — Số xưởng, sản phẩm, tài khoản theo vai trò, yêu cầu báo giá theo trạng thái
router.get('/stats', controller.getStats);

// GET /api/admin/users — Admin — Danh sách người dùng; lọc role, status, q
router.get('/users', validate({ query: listUsersQuery }), controller.listUsers);

// PATCH /api/admin/users/:id/status — Admin — Khóa hoặc mở khóa; khóa thì xóa mọi phiên của người đó
router.patch('/users/:id/status', validate({ params: idParams, body: updateUserStatusSchema }), controller.updateUserStatus);

// POST /api/admin/users/:id/reset-password — Admin — Cấp lại mật khẩu tạm; không áp dụng cho Admin (404)
router.post('/users/:id/reset-password', validate({ params: idParams }), controller.resetUserPassword);

// GET /api/admin/news — Admin — Danh sách tin mọi trạng thái; lọc status
router.get('/news', validate({ query: adminListQuery }), controller.listNews);

// POST /api/admin/news — Admin — Tạo tin
router.post('/news', validate({ body: createNewsSchema }), controller.createNews);

// PATCH /api/admin/news/:id — Admin — Sửa, đăng, ẩn tin
router.patch('/news/:id', validate({ params: idParams, body: updateNewsSchema }), controller.updateNews);

// DELETE /api/admin/news/:id — Admin — Xóa tin DRAFT (đã đăng hoặc đã ẩn thì 409 NEWS_NOT_DRAFT)
router.delete('/news/:id', validate({ params: idParams }), controller.deleteNews);

// POST /api/admin/categories — Admin — Thêm danh mục
router.post('/categories', validate({ body: createCategorySchema }), controller.createCategory);

// PATCH /api/admin/categories/:id — Admin — Sửa danh mục
router.patch('/categories/:id', validate({ params: idParams, body: updateCategorySchema }), controller.updateCategory);

export default router;
