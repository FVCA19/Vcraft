// Schema zod cho /api/news (công khai) và /api/admin/news (Admin đăng, sửa tin), theo openapi.yaml.
import { z } from 'zod';
import { optionalText } from '../../utils/schemas.js';

export const NEWS_TYPES = ['GIA_NGUYEN_LIEU', 'LICH_CAT_DIEN', 'CHINH_SACH', 'SU_KIEN'];

export const publicListQuery = z.object({
  type: z.enum(NEWS_TYPES).optional(),
  page: z.coerce.number().int().min(1).max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const slugParams = z.object({
  slug: z.string().trim().min(1).max(200), // VARCHAR(200) như cột news.slug
});

// ----- Admin quản lý tin: /api/admin/news (theo NewsInput trong openapi.yaml) -----

export const NEWS_STATUSES = ['DRAFT', 'PUBLISHED', 'HIDDEN'];

export const adminListQuery = z.object({
  status: z.enum(NEWS_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createNewsSchema = z.object({
  title: z.string().trim().min(2, 'Tiêu đề ít nhất 2 ký tự').max(200),
  type: z.enum(NEWS_TYPES),
  summary: optionalText(500),
  content: z.string().trim().min(1, 'Nhập nội dung tin'),
  coverImageId: z.int32().positive().nullable().optional(), // null = bỏ ảnh bìa
  isPinned: z.boolean().optional(),
  status: z.enum(NEWS_STATUSES).optional(), // không gửi thì là DRAFT
});

// Sửa: gửi trường nào thì đổi trường đó
export const updateNewsSchema = createNewsSchema.partial();
