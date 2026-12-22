// Dữ liệu yêu cầu báo giá và bộ lọc của khách mua sỉ.
import { z } from 'zod';
import { QuoteStatus, Unit } from '@prisma/client';

export const params = z.object({ code: z.string().regex(/^[A-Za-z0-9-]{1,20}$/) });
export const query = z.object({
  status: z.enum(QuoteStatus).optional(),
  page: z.coerce.number().int().positive().max(40000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export const versionBody = z.strictObject({ version: z.int32().nonnegative() });
export const input = z.strictObject({
  categoryId: z.int32().positive(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1),
  quantity: z.number().positive().max(9999999999.99).multipleOf(0.01),
  unit: z.enum(Unit),
  budgetMax: z.number().int().min(0).max(99999999999999).nullable().optional(),
  neededBy: z.iso.date().transform(day => new Date(day)),
  biddingClosesAt: z.iso.datetime({ offset: true }).transform(value => new Date(value)),
  deliveryAddress: z.string().trim().min(1).max(255),
  imageIds: z.array(z.int32().positive()).max(10).refine(ids => new Set(ids).size === ids.length).optional(),
});
export const patch = input.partial().extend({ version: versionBody.shape.version.optional() })
  .refine(body => Object.keys(body).some(key => key !== 'version'), 'Cần có nội dung chỉnh sửa');
