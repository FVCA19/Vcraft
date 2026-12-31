// Route /api/categories: công khai, ai cũng xem được.
import { Router } from 'express';
import * as controller from './categories.controller.js';

const router = Router();

// GET /api/categories — Công khai — Toàn bộ danh mục, đã sắp theo sortOrder
router.get('/', controller.list);

export default router;
