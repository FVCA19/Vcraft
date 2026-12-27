// Route /api/news: công khai, ai cũng đọc được tin đã đăng.
import { Router } from 'express';
import * as controller from './news.controller.js';
import { publicListQuery, slugParams } from './news.schema.js';
import { validate } from '../../middlewares/validate.js';

const router = Router();

// GET /api/news — Công khai — Tin PUBLISHED, tin ghim lên đầu; lọc type; phân trang
router.get('/', validate({ query: publicListQuery }), controller.list);

// GET /api/news/:slug — Công khai — Chi tiết tin
router.get('/:slug', validate({ params: slugParams }), controller.show);

export default router;
