// Đường dẫn công khai và đường dẫn dành cho xưởng đã duyệt.
import { Router } from 'express';
import { requireAuth, requireActiveArtisan } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { params, qrQuery, listQuery, createBody, patchBody } from './batches.schema.js';
import * as controller from './batches.controller.js';

import { milestone, changes, order, completion, milestoneParams } from './journal.schema.js';
import { change, template } from './journal.controller.js';

export const publicBatches = Router();
export const artisanBatches = Router();

// GET /api/batches/stages — Công khai — Danh sách công đoạn
publicBatches.get('/stages', controller.stages);
// GET /api/batches/:code — Công khai — Truy xuất lô
publicBatches.get('/:code', validate({ params }), controller.show);
// GET /api/batches/:code/qr — Công khai — Ảnh mã QR
publicBatches.get('/:code/qr', validate({ params, query: qrQuery }), controller.qr);
// GET /lo/:code — Công khai — Trang mở từ điện thoại
export const landing = [validate({ params }), controller.landing];

artisanBatches.use(requireAuth, requireActiveArtisan);
// GET /api/artisan/batches/:code/template — Nghệ nhân — Điền sẵn từ lô cũ
artisanBatches.get('/:code/template', validate({ params }), template);
// POST /api/artisan/batches/:code/milestones — Nghệ nhân — Thêm mốc kèm ảnh
artisanBatches.post('/:code/milestones', validate({ params, body: milestone }), change('create'));
// PUT /api/artisan/batches/:code/milestones/order — Nghệ nhân — Đổi thứ tự
artisanBatches.put('/:code/milestones/order', validate({ params, body: order }), change('order'));
// PATCH /api/artisan/batches/:code/milestones/:id — Nghệ nhân — Sửa mốc
artisanBatches.patch('/:code/milestones/:id', validate({ params: milestoneParams, body: changes }), change('edit'));
// DELETE /api/artisan/batches/:code/milestones/:id — Nghệ nhân — Xóa mốc
artisanBatches.delete('/:code/milestones/:id', validate({ params: milestoneParams }), change('delete'));
// POST /api/artisan/batches/:code/complete — Nghệ nhân — Chốt nhật ký
artisanBatches.post('/:code/complete', validate({ params, body: completion }), change('complete'));
// GET /api/artisan/batches — Nghệ nhân — Danh sách lô của xưởng
artisanBatches.get('/', validate({ query: listQuery }), controller.list);
// POST /api/artisan/batches — Nghệ nhân — Tạo lô
artisanBatches.post('/', validate({ body: createBody }), controller.create);
// GET /api/artisan/batches/:code — Nghệ nhân — Xem lô của xưởng
artisanBatches.get('/:code', validate({ params }), controller.show);
// PATCH /api/artisan/batches/:code — Nghệ nhân — Sửa lô đang sản xuất
artisanBatches.patch('/:code', validate({ params, body: patchBody }), controller.update);
