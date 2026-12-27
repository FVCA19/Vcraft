// Schema zod cho /api/news (tham số type, page, limit, slug trong openapi.yaml).
import { z } from 'zod';

export const NEWS_TYPES = ['GIA_NGUYEN_LIEU', 'LICH_CAT_DIEN', 'CHINH_SACH', 'SU_KIEN'];

export const publicListQuery = z.object({
  type: z.enum(NEWS_TYPES).optional(),
  page: z.coerce.number().int().min(1).max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const slugParams = z.object({
  slug: z.string().trim().min(1).max(200), // VARCHAR(200) như cột news.slug
});
