// Controller /api/products và /api/artisan/products: đọc request, gọi service và trả response.
import * as productsService from './products.service.js';
import { ok, created, noContent, paginated } from '../../utils/response.js';

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await productsService.listProducts(query);
  paginated(res, items, { page: query.page, limit: query.limit, total });
}

export async function facets(_req, res) {
  ok(res, await productsService.getFacets());
}

export async function show(req, res) {
  ok(res, await productsService.getProductBySlug(req.validated.params.slug));
}

export async function listOwn(req, res) {
  const query = req.validated.query;
  const { items, total } = await productsService.listOwnProducts(req.user.workshopId, query);
  paginated(res, items, { page: query.page, limit: query.limit, total });
}

export async function showOwn(req, res) {
  ok(res, await productsService.getOwnProduct(req.user.workshopId, req.validated.params.id));
}

export async function create(req, res) {
  created(res, await productsService.createProduct(req.user, req.validated.body));
}

export async function update(req, res) {
  ok(res, await productsService.updateProduct(req.user, req.validated.params.id, req.validated.body));
}

export async function remove(req, res) {
  await productsService.deleteProduct(req.user, req.validated.params.id);
  noContent(res);
}
