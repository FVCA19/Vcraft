// Schema zod cho /api/notifications (tham số unreadOnly, page, limit trong openapi.yaml).
import { z } from 'zod';

export const listNotificationsQuery = z.object({
  // Không dùng z.coerce.boolean: nó đổi chuỗi "false" thành true. Chỉ nhận đúng "true"/"false".
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
