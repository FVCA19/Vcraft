// Ràng buộc đầu vào theo BatchInput và giới hạn cột PostgreSQL.
import { z } from 'zod';

export const params = z.object({ code: z.string().regex(/^[a-zA-Z0-9-]{1,20}$/) });
export const qrQuery = z.object({
  format: z.enum(['png', 'svg']).default('png'),
  size: z.coerce.number().int().min(128).max(1024).default(512),
});
export const listQuery = z.object({
  status: z.enum(['IN_PROGRESS', 'COMPLETED']).optional(),
  page: z.coerce.number().int().positive().max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export const createBody = z.strictObject({
  name: z.string().trim().min(1).max(180),
  startedOn: z.iso.date().refine(day => !day.startsWith('0000')).transform(day => new Date(day)),
  material: z.string().trim().max(100).optional(),
  pattern: z.string().trim().max(100).optional(),
  story: z.string().trim().optional(),
  lengthM: z.number().min(0).max(999999.99).multipleOf(0.01).optional(),
  coverImageId: z.int32().positive().nullable().optional(),
});
export const patchBody = createBody.partial().refine(body => Object.keys(body).length > 0,
  'Cần ít nhất một trường để sửa');
