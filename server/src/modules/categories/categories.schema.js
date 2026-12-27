// Schema zod cho Admin thêm, sửa danh mục: /api/admin/categories (theo CategoryInput trong openapi.yaml).
import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Tên danh mục ít nhất 2 ký tự').max(100),
  defaultUnit: z.enum(['MET', 'CHIEC', 'BO']),
  sortOrder: z.int32().min(0).optional(), // không gửi thì là 0
});

// Sửa: gửi trường nào thì đổi trường đó
export const updateCategorySchema = createCategorySchema.partial();
