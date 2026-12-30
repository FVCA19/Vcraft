// Trả dữ liệu lô, mã QR và trang truy xuất khi quét mã.
import { ok, created, paginated } from '../../utils/response.js';
import * as service from './batches.service.js';
import { renderBatch } from './batches.page.js';

export function stages(_req, res) {
  ok(res, service.stages);
}

export async function list(req, res) {
  const { data, meta } = await service.listBatches(req.user.workshopId, req.validated.query);
  paginated(res, data, meta);
}

export async function show(req, res) {
  ok(res, await service.getBatch(req.validated.params.code, req.user?.workshopId));
}

export async function create(req, res) {
  created(res, await service.saveBatch(req.user, req.validated.body));
}

export async function update(req, res) {
  ok(res, await service.saveBatch(req.user, req.validated.body, req.validated.params.code));
}

export async function qr(req, res) {
  const { type, data } = await service.renderQr(req.validated.params.code, req.validated.query);
  res.set('Cache-Control', 'no-store').type(type).send(data);
}

export async function landing(req, res) {
  const batch = await service.getBatch(req.validated.params.code);
  res.type('html').send(renderBatch(batch));
}
