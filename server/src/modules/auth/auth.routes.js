// Route /api/auth/*: đăng ký, đăng nhập, đăng xuất, xem người đang đăng nhập.
import { Router } from 'express';
import * as controller from './auth.controller.js';
import { registerSchema, loginSchema } from './auth.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

// POST /api/auth/register — Công khai — Tạo tài khoản BUYER (ACTIVE) hoặc ARTISAN (PENDING), tạo phiên
router.post('/register', validate({ body: registerSchema }), controller.register);

// POST /api/auth/login — Công khai — Đăng nhập bằng email và mật khẩu
router.post('/login', validate({ body: loginSchema }), controller.login);

// POST /api/auth/logout — Đăng nhập — Xóa phiên, trả 204
router.post('/logout', requireAuth, controller.logout);

// GET /api/auth/me — Đăng nhập — Người đang đăng nhập; 401 nếu chưa
router.get('/me', requireAuth, controller.me);

export default router;
