// Schema zod cho /api/me và /api/me/password (theo MeUpdate, PasswordChange trong openapi.yaml).
import { z } from 'zod';
import { fullNameSchema, phoneSchema, passwordSchema } from '../auth/auth.schema.js';

// Mọi trường đều không bắt buộc: gửi trường nào thì sửa trường đó
export const updateMeSchema = z.object({
  fullName: fullNameSchema.optional(),
  phone: phoneSchema.optional(),
  avatarImageId: z.int().positive().nullable().optional(), // null = bỏ ảnh đại diện
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại'),
  newPassword: passwordSchema,
});
