// Schema zod cho /api/workshops và /api/artisan/workshop (theo openapi.yaml).
import { z } from 'zod';
import { optionalText } from '../../utils/schemas.js';
import { phoneSchema } from '../auth/auth.schema.js';

export const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(120).optional(),
  // Không dùng z.coerce.boolean: nó đổi chuỗi "false" thành true. Chỉ nhận đúng "true"/"false".
  openForVisit: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const slugParams = z.object({
  slug: z.string().trim().min(1).max(160),
});

// PATCH /api/artisan/workshop: gửi trường nào thì sửa trường đó (theo WorkshopUpdate)
export const updateWorkshopSchema = z
  .object({
    name: z.string().trim().min(2, 'Tên xưởng ít nhất 2 ký tự').max(150).optional(),
    tagline: optionalText(255),
    story: optionalText(),
    foundedYear: z.int().min(1000).max(2100).nullable().optional(),
    generation: z.int().min(1).max(100).nullable().optional(),
    address: z.string().trim().min(5, 'Nhập địa chỉ trong làng').max(255).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    phone: phoneSchema.nullable().optional(),
    isOpenForVisit: z.boolean().optional(),
    visitHours: optionalText(120),
    visitExperiences: optionalText(255),
    coverImageId: z.int32().positive().nullable().optional(), // null = bỏ ảnh bìa
    // Bỏ id trùng ngay khi validate, để tạo bảng nối workshop_categories không bị trùng khóa
    categoryIds: z
      .array(z.int32().positive())
      .max(10)
      .transform((ids) => [...new Set(ids)])
      .optional(),
  })
  // Tọa độ đi theo cặp: sửa một nửa thì ghim bản đồ nhảy sai chỗ
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), {
    path: ['lng'],
    message: 'Gửi cả vĩ độ và kinh độ',
  });

// PUT /api/artisan/workshop/images: cả thư viện ảnh theo thứ tự hiển thị; mảng rỗng = xóa hết
export const replaceImagesSchema = z
  .array(
    z.object({
      imageId: z.int32().positive(),
      caption: optionalText(255),
    }),
  )
  .max(30, 'Thư viện tối đa 30 ảnh')
  // Bảng workshop_images không cấm trùng, nhưng một ảnh hiện hai lần trong thư viện là lỗi giao diện
  .refine((items) => new Set(items.map((i) => i.imageId)).size === items.length, 'Có ảnh bị lặp');
