// Phân quyền theo từng thao tác trên yêu cầu báo giá.
import { Router } from 'express';
import { requireActiveArtisan, requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { input, patch, params, query, versionBody } from './quotes.schema.js';
import * as schema from './quotes.schema.js';
import * as controller from './quotes.controller.js';

const router = Router();
router.use(requireAuth);
const buyer = requireRole('BUYER');
// GET /api/quotes — Khách — Danh sách của tôi
router.get('/', buyer, validate({ query }), controller.list);
// POST /api/quotes — Khách — Tạo nháp
router.post('/', buyer, validate({ body: input }), controller.create);
// PATCH /api/quotes/:code — Khách — Sửa nháp
router.patch('/:code', buyer, validate({ params, body: patch }), controller.update);
// DELETE /api/quotes/:code — Khách — Xóa nháp
router.delete('/:code', buyer, validate({ params }), controller.remove);
// POST /api/quotes/:code/send — Khách — Mời các xưởng chào giá
router.post('/:code/send', buyer, validate({ params, body: versionBody }), controller.send);

router.get('/:code', (req, res, next) =>
  req.user.role === 'ARTISAN' ? requireActiveArtisan(req, res, next) : next(), validate({ params }), controller.show);
router.put('/:code/my-bid', requireActiveArtisan, validate({ params, body: schema.bidBody }), controller.bid);
router.delete('/:code/my-bid', requireActiveArtisan, validate({ params }), controller.bid);
router.post('/:code/accept', buyer, validate({ params, body: schema.acceptBody }), controller.buyerAction('accept'));
router.post('/:code/cancel', buyer, validate({ params, body: schema.cancelBody }), controller.buyerAction('cancel'));
router.post('/:code/confirm-delivery', buyer, validate({ params, body: versionBody }), controller.buyerAction('confirm-delivery'));
router.post('/:code/start-production', requireActiveArtisan, validate({ params, body: versionBody }), controller.production);
router.post('/:code/batches', requireActiveArtisan, validate({ params, body: schema.batchBody }), controller.production);
router.delete('/:code/batches/:batchCode', requireActiveArtisan, validate({ params: schema.batchParams }), controller.production);

export const artisanQuotes = Router();
artisanQuotes.use(requireAuth, requireActiveArtisan);
artisanQuotes.get('/open', validate({ query: schema.openQuery }), controller.artisanList(true));
artisanQuotes.get('/', validate({ query: schema.mineQuery }), controller.artisanList(false));

export const adminQuotes = Router();
adminQuotes.get('/', requireAuth, requireRole('ADMIN'), validate({ query: schema.adminQuery }), controller.list);

export default router;
