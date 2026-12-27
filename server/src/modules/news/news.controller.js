// Controller /api/news: đọc request, gọi service và trả response.
import * as newsService from './news.service.js';
import { ok, paginated } from '../../utils/response.js';

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await newsService.listPublicNews(query);
  paginated(res, items, { page: query.page, limit: query.limit, total });
}

export async function show(req, res) {
  ok(res, await newsService.getPublicNews(req.validated.params.slug));
}
