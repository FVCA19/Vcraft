// Controller /api/categories: đọc request, gọi service và trả response.
import * as categoriesService from './categories.service.js';
import { ok } from '../../utils/response.js';

export async function list(_req, res) {
  ok(res, await categoriesService.listCategories());
}
