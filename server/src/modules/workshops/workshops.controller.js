// Controller /api/workshops và /api/artisan/workshop: đọc request, gọi service và trả response.
import * as workshopsService from './workshops.service.js';
import { ok, paginated } from '../../utils/response.js';

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await workshopsService.listWorkshops(query);
  paginated(res, items, { page: query.page, limit: query.limit, total });
}

export async function map(_req, res) {
  ok(res, await workshopsService.listMapPins());
}

export async function show(req, res) {
  ok(res, await workshopsService.getWorkshopBySlug(req.validated.params.slug));
}

export async function showOwn(req, res) {
  ok(res, await workshopsService.getOwnWorkshop(req.user.workshopId));
}

export async function updateOwn(req, res) {
  ok(res, await workshopsService.updateOwnWorkshop(req.user, req.validated.body));
}

export async function replaceImages(req, res) {
  ok(res, await workshopsService.replaceWorkshopImages(req.user, req.validated.body));
}
