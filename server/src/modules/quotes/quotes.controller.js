// Chuyển dữ liệu đã kiểm tra sang dịch vụ báo giá.
import { ok, created, paginated, noContent } from '../../utils/response.js';
import * as service from './quotes.service.js';

export async function list(req, res) {
  const { data, meta } = await service.list(req.user, req.validated.query);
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

export async function show(req, res) {
  ok(res, await service.show(req.user, req.validated.params.code));
}

export async function bid(req, res) {
  const { params, body } = req.validated;
  const result = await service.changeBid(req.user, params.code, body);
  if (!body) return noContent(res);
  ok(res, result);
}

export const buyerAction = action => async (req, res) => {
  const { params, body } = req.validated;
  ok(res, await service.buyerAction(req.user, params.code, action, body));
};

export async function production(req, res) {
  const { params, body } = req.validated;
  const result = await service.production(req.user, params.code, body ?? params);
  if (params.batchCode) return noContent(res);
  ok(res, result);
}

export const artisanList = open => async (req, res) => {
  const { data, meta } = await service.artisanList(req.user.workshopId, req.validated.query, open);
  paginated(res, data, meta);
};
