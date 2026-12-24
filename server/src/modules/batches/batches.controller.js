// Trả dữ liệu lô, mã QR và trang truy xuất khi quét mã.
import QRCode from 'qrcode';
import { ok, created, paginated } from '../../utils/response.js';
import { baseUrl } from '../../utils/network.js';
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
  const { format, size } = req.validated.query;
  const { code } = await service.getBatch(req.validated.params.code);
  const url = `${baseUrl}/lo/${code}`;
  const options = { width: size, margin: 4 };
  res.set('Cache-Control', 'no-store');
  if (format === 'svg') {
    return res.type('image/svg+xml').send(await QRCode.toString(url, { ...options, type: 'svg' }));
  }
  res.type('image/png').send(await QRCode.toBuffer(url, options));
}

export async function landing(req, res) {
  const batch = await service.getBatch(req.validated.params.code);
  res.type('html').send(renderBatch(batch));
}
