// Route /api/products (công khai) và /api/artisan/products (nghệ nhân quản lý sản phẩm của xưởng mình).
import { Router } from 'express';
import * as controller from './products.controller.js';
import {
  publicListQuery, slugParams, artisanListQuery, createProductSchema, updateProductSchema,
} from './products.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireActiveArtisan } from '../../middlewares/auth.js';
import { idParams } from '../../utils/schemas.js';

export const publicProducts = Router();

// GET /api/products — Công khai — Sản phẩm PUBLISHED; lọc q, category, workshop, color, material, minPrice, maxPrice; sort; phân trang
publicProducts.get('/', validate({ query: publicListQuery }), controller.list);

// GET /api/products/facets — Công khai — Giá trị cho bộ lọc: màu, chất liệu, hoa văn, khoảng giá
// Khai báo trước /:slug, nếu không "facets" bị hiểu là slug của một sản phẩm
publicProducts.get('/facets', controller.facets);

// GET /api/products/:slug — Công khai — Chi tiết: ảnh, thông tin, xưởng, lô, sản phẩm cùng lô
publicProducts.get('/:slug', validate({ params: slugParams }), controller.show);

export const artisanProducts = Router();
artisanProducts.use(requireAuth, requireActiveArtisan);

// GET /api/artisan/products — Nghệ nhân — Sản phẩm của xưởng mình, mọi trạng thái; lọc status
artisanProducts.get('/', validate({ query: artisanListQuery }), controller.listOwn);

// POST /api/artisan/products — Nghệ nhân — Tạo sản phẩm, mặc định DRAFT
artisanProducts.post('/', validate({ body: createProductSchema }), controller.create);

// GET /api/artisan/products/:id — Nghệ nhân — Chi tiết để đổ vào form sửa
artisanProducts.get('/:id', validate({ params: idParams }), controller.showOwn);

// PATCH /api/artisan/products/:id — Nghệ nhân — Sửa thông tin, imageIds (theo thứ tự), đổi status
artisanProducts.patch('/:id', validate({ params: idParams, body: updateProductSchema }), controller.update);

// DELETE /api/artisan/products/:id — Nghệ nhân — Chỉ xóa được bản DRAFT; đã đăng thì chuyển HIDDEN
artisanProducts.delete('/:id', validate({ params: idParams }), controller.remove);
