// Chuyển dữ liệu đã kiểm tra sang dịch vụ báo giá.
import { ok, created, paginated, noContent } from '../../utils/response.js';
import * as service from './quotes.service.js';

export async function list(req, res) {
  const { data, meta } = await service.list(req.user.id, req.validated.query);
  paginated(res, data, meta);
}

export async function create(req, res) {
  created(res, await service.save(req.user.id, req.validated.body));
}

export async function update(req, res) {
  ok(res, await service.save(req.user.id, req.validated.body, req.validated.params.code));
}

export async function remove(req, res) {
  await service.remove(req.user.id, req.validated.params.code);
  noContent(res);
}

export async function send(req, res) {
  ok(res, await service.send(req.user.id, req.validated.params.code, req.validated.body.version));
}
