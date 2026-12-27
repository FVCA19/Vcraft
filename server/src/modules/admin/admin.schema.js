// Schema zod cho /api/admin/* (theo ArtisanCreate, tham số /admin/users trong openapi.yaml).
import { z } from 'zod';
import { emailSchema, fullNameSchema, phoneSchema } from '../auth/auth.schema.js';

export const createArtisanSchema = z
  .object({
    email: emailSchema,
    fullName: fullNameSchema,
    phone: phoneSchema.optional(),
    workshopName: z.string().trim().min(2, 'Tên xưởng ít nhất 2 ký tự').max(150),
    address: z.string().trim().min(5, 'Nhập địa chỉ trong làng').max(255),
    // Bỏ id trùng ngay khi validate, để tạo bảng nối workshop_categories không bị trùng khóa
    categoryIds: z
      .array(z.int().positive())
      .max(10)
      .transform((ids) => [...new Set(ids)])
      .optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  })
  // Tọa độ đi theo cặp: thiếu một nửa thì ghim bản đồ sai chỗ
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), {
    path: ['lng'],
    message: 'Nhập cả vĩ độ và kinh độ, hoặc bỏ trống cả hai',
  });

export const listUsersQuery = z.object({
  role: z.enum(['ADMIN', 'ARTISAN', 'BUYER']).optional(),
  status: z.enum(['ACTIVE', 'LOCKED']).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'LOCKED']),
});
