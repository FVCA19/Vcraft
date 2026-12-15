// Route /api/images: tải ảnh lên và xóa ảnh chưa dùng.
import { Router } from 'express';
import * as controller from './images.controller.js';
import { imageIdParamsSchema } from './images.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { uploadImages } from '../../middlewares/upload.js';

const router = Router();

router.use(requireAuth);

// POST /api/images — Đăng nhập — Upload 1–10 ảnh; backend sinh 3 biến thể WebP, trả về id và URL từng biến thể
// Nghệ nhân PENDING cũng gọi được, để tải ảnh giấy xác nhận khi nộp hồ sơ
router.post('/', uploadImages('files'), controller.upload);

// DELETE /api/images/:id — Người upload — Xóa ảnh chưa gắn vào đâu; đang dùng thì IMAGE_IN_USE
router.delete('/:id', validate({ params: imageIdParamsSchema }), controller.remove);

export default router;
