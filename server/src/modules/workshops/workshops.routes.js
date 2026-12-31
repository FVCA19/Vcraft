// Route /api/workshops (công khai) và /api/artisan/workshop (nghệ nhân sửa xưởng mình).
import { Router } from 'express';
import * as controller from './workshops.controller.js';
import { listQuery, slugParams, updateWorkshopSchema, replaceImagesSchema } from './workshops.schema.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireActiveArtisan } from '../../middlewares/auth.js';

const router = Router();

// GET /api/workshops — Công khai — Danh sách xưởng; lọc q, category (slug), openForVisit; có phân trang
router.get('/', validate({ query: listQuery }), controller.list);

// GET /api/workshops/map — Công khai — Dữ liệu gọn cho ghim bản đồ, không phân trang
// Khai báo trước /:slug, nếu không "map" bị hiểu là slug của một xưởng
router.get('/map', controller.map);

// GET /api/workshops/:slug — Công khai — Hồ sơ đầy đủ: câu chuyện, ảnh, chứng nhận, danh mục
router.get('/:slug', validate({ params: slugParams }), controller.show);

export default router;

// Không có :slug hay :id: nghệ nhân chỉ có một xưởng, lấy từ phiên đăng nhập, nên không thể sửa nhầm xưởng khác
export const artisanWorkshop = Router();
artisanWorkshop.use(requireAuth, requireActiveArtisan);

// GET /api/artisan/workshop — Nghệ nhân — Xưởng của mình, kèm cả trường chưa công khai
artisanWorkshop.get('/', controller.showOwn);

// PATCH /api/artisan/workshop — Nghệ nhân — Sửa thông tin, tọa độ, isOpenForVisit, categoryIds, coverImageId
artisanWorkshop.patch('/', validate({ body: updateWorkshopSchema }), controller.updateOwn);

// PUT /api/artisan/workshop/images — Nghệ nhân — Thay cả thư viện ảnh bằng [{ imageId, caption }] theo thứ tự
artisanWorkshop.put('/images', validate({ body: replaceImagesSchema }), controller.replaceImages);
