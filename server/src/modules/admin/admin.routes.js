// Route /api/admin/* (trừ báo giá): chỉ Admin gọi được.
import { Router } from 'express';
import * as controller from './admin.controller.js';
import { createArtisanSchema } from './admin.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

// POST /api/admin/artisans — Admin — Cấp tài khoản nghệ nhân kèm xưởng; trả mật khẩu tạm một lần
router.post('/artisans', validate({ body: createArtisanSchema }), controller.createArtisan);

export default router;
