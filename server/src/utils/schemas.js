// Mảnh schema zod dùng chung cho nhiều module: ô chữ không bắt buộc, id trên URL, ngày không ở tương lai.
import { z } from 'zod';

/**
 * Ô chữ không bắt buộc, xóa được: gửi chuỗi rỗng hoặc `null` thì lưu `null` (ví dụ xóa khẩu hiệu xưởng),
 * không gửi thì giữ nguyên.
 * @param {number} [max] Độ dài tối đa (theo VARCHAR của cột); bỏ trống với cột TEXT.
 * @returns {z.ZodType<string|null|undefined>}
 */
export function optionalText(max) {
  const text = max ? z.string().trim().max(max) : z.string().trim();
  return text
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v));
}

// Tham số :id trên URL; int32 vì cột id là INT
export const idParams = z.object({
  id: z.coerce.number().pipe(z.int32().positive()),
});

/**
 * Ngày dạng YYYY-MM-DD, không sau hôm nay (ngày cấp giấy, ngày làm…). Đổi sang Date để Prisma ghi cột DATE.
 * @returns {z.ZodType<Date>}
 */
export function pastDate() {
  return z.iso
    .date()
    // So theo ngày giờ máy chủ (laptop ở Việt Nam). Không dùng toISOString vì đó là giờ UTC:
    // từ 0h đến 7h sáng nó vẫn là hôm qua, nên ngày hôm nay bị báo là "sau hôm nay"
    .refine((day) => day <= new Date().toLocaleDateString('sv-SE'), 'Ngày không được sau hôm nay')
    .transform((day) => new Date(day));
}
