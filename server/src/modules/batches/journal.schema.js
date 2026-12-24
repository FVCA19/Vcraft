// Kiểm tra mốc nhật ký, thứ tự và ngày hoàn thành.
import { z } from 'zod';
import { MilestoneStage } from '@prisma/client';
import { params } from './batches.schema.js';

const id = z.int32().positive();
const day = z.iso.date().refine(value => !value.startsWith('0000')).transform(value => new Date(value));
export const milestoneParams = params.extend({ id: z.coerce.number().pipe(id) });
export const milestone = z.strictObject({
  stage: z.enum(MilestoneStage),
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().optional(),
  happenedOn: day,
  imageIds: z.array(id).max(10).refine(ids => new Set(ids).size === ids.length, 'Ảnh bị trùng').optional(),
});
export const changes = milestone.partial().refine(body => Object.keys(body).length > 0, 'Cần nội dung sửa');
export const order = z.strictObject({ ids: z.array(id).refine(ids => new Set(ids).size === ids.length, 'Mốc bị trùng') });
export const completion = z.strictObject({ completedOn: day });
