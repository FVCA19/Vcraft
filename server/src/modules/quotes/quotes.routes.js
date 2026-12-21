// Các thao tác của khách mua sỉ trên yêu cầu của mình.
import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { input, patch, params, query, versionBody } from './quotes.schema.js';
import * as controller from './quotes.controller.js';

const router = Router();
router.use(requireAuth, requireRole('BUYER'));
// GET /api/quotes — Khách — Danh sách của tôi
router.get('/', validate({ query }), controller.list);
// POST /api/quotes — Khách — Tạo nháp
router.post('/', validate({ body: input }), controller.create);
// PATCH /api/quotes/:code — Khách — Sửa nháp
router.patch('/:code', validate({ params, body: patch }), controller.update);
// DELETE /api/quotes/:code — Khách — Xóa nháp
router.delete('/:code', validate({ params }), controller.remove);
// POST /api/quotes/:code/send — Khách — Mời các xưởng chào giá
router.post('/:code/send', validate({ params, body: versionBody }), controller.send);

export default router;
