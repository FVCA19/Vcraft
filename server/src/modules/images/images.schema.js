// Schema zod cho /api/images (phần file ảnh được kiểm tra ở middlewares/upload.js và images.service.js).
import { z } from 'zod';

export const imageIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});
