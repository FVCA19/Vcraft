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
  // Đăng ký trên web chỉ tạo tài khoản khách: Admin tạo bằng script seed, nghệ nhân do Admin cấp
  // sau khi kiểm tra giấy tờ ngoài đời. Vẫn nhận `role: "BUYER"` cho giao diện cũ còn gửi trường này.
  role: z
    .enum(['BUYER'], 'Chỉ đăng ký được tài khoản khách; tài khoản nghệ nhân do Ban quản lý cấp')
    .optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Nhập mật khẩu'),
});
