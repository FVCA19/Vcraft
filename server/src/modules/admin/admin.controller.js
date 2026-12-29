// Controller /api/admin/* (trừ báo giá): đọc request, gọi service và trả response.
import * as adminService from './admin.service.js';
import * as newsService from '../news/news.service.js';
import * as categoriesService from '../categories/categories.service.js';
import { ok, created, noContent, paginated } from '../../utils/response.js';

export async function createArtisan(req, res) {
  created(res, await adminService.createArtisan(req.validated.body));
}

export async function listNews(req, res) {
  const query = req.validated.query;
  const { items, total } = await newsService.listAdminNews(query);
  paginated(res, items, { page: query.page, limit: query.limit, total });
}

export async function createNews(req, res) {
  created(res, await newsService.createNews(req.user.id, req.validated.body));
}

export async function updateNews(req, res) {
  ok(res, await newsService.updateNews(req.user.id, req.validated.params.id, req.validated.body));
}

export async function deleteNews(req, res) {
  await newsService.deleteNews(req.validated.params.id);
  noContent(res);
}

export async function listUsers(req, res) {
  const query = req.validated.query;
  const { items, total } = await adminService.listUsers(query);
  paginated(res, items, { page: query.page, limit: query.limit, total });
}

export async function updateUserStatus(req, res) {
  ok(res, await adminService.updateUserStatus(req.user.id, req.validated.params.id, req.validated.body.status));
}

export async function resetUserPassword(req, res) {
  ok(res, await adminService.resetUserPassword(req.validated.params.id));
}

export async function getStats(_req, res) {
  ok(res, await adminService.getStats());
}

export async function createCategory(req, res) {
  created(res, await categoriesService.createCategory(req.validated.body));
}

export async function updateCategory(req, res) {
  ok(res, await categoriesService.updateCategory(req.validated.params.id, req.validated.body));
}
