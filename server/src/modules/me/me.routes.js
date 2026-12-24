// Route /api/me/*: tài khoản của chính người đang đăng nhập.
import { Router } from 'express';
import * as controller from './me.controller.js';
import { updateMeSchema, changePasswordSchema } from './me.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireAuthAllowTempPassword } from '../../middlewares/auth.js';

const router = Router();

// PATCH /api/me — Đăng nhập — Sửa fullName, phone, avatarImageId
router.patch('/', requireAuth, validate({ body: updateMeSchema }), controller.updateMe);

// POST /api/me/password — Đăng nhập — Đổi mật khẩu; tắt mustChangePassword; xóa mọi phiên khác của người đó.
// Cho phép tài khoản còn mật khẩu tạm, vì đây chính là API để thoát khỏi trạng thái đó.
router.post(
  '/password',
  requireAuthAllowTempPassword,
  validate({ body: changePasswordSchema }),
  controller.changePassword,
);

export default router;
