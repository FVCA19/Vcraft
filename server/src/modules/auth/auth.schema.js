// Schema zod validate dữ liệu cho /api/auth/* (theo RegisterInput, LoginInput trong openapi.yaml).
import { z } from 'zod';

// Email lưu chữ thường (docs/schema.md) nên chuẩn hóa trước khi kiểm tra định dạng
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(255)
  .pipe(z.email('Email không đúng định dạng'));

// Dùng chung cho đăng ký và đổi mật khẩu. Tối đa 72 vì bcrypt bỏ qua phần sau 72 byte
export const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự')
  .regex(/[A-Za-z]/, 'Mật khẩu phải có chữ cái')
  .regex(/\d/, 'Mật khẩu phải có chữ số');

export const fullNameSchema = z.string().trim().min(2, 'Họ tên ít nhất 2 ký tự').max(120);

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^0\d{9}$/, 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: fullNameSchema,
  phone: phoneSchema.optional(),
  // Admin chỉ được tạo bằng script seed, không tự đăng ký được
  role: z.enum(['BUYER', 'ARTISAN'], 'Vai trò chỉ được là BUYER hoặc ARTISAN'),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Nhập mật khẩu'),
});
