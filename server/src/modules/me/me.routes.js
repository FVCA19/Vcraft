// Route /api/me/*: tài khoản của chính người đang đăng nhập.
import { Router } from 'express';
import * as controller from './me.controller.js';
import { updateMeSchema, changePasswordSchema } from './me.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.use(requireAuth);

// PATCH /api/me — Đăng nhập — Sửa fullName, phone, avatarImageId
router.patch('/', validate({ body: updateMeSchema }), controller.updateMe);

// POST /api/me/password — Đăng nhập — Đổi mật khẩu; xóa mọi phiên khác của người đó
router.post('/password', validate({ body: changePasswordSchema }), controller.changePassword);

export default router;
