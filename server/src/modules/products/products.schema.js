// Schema zod cho /api/products và /api/artisan/products (theo openapi.yaml).
import { z } from 'zod';
import { optionalText } from '../../utils/schemas.js';

const page = z.coerce.number().int().min(1).max(40000000).default(1);
const limit = z.coerce.number().int().min(1).max(50).default(20);
// Giá VND là số nguyên ≥ 0; cột DECIMAL(14,0) nên tối đa 14 chữ số
const price = z.coerce.number().int().min(0).max(99999999999999);

export const publicListQuery = z
  .object({
    q: z.string().trim().max(100).optional(),
    category: z.string().trim().max(120).optional(),
    workshop: z.string().trim().max(160).optional(),
    color: z.string().trim().max(50).optional(),
    material: z.string().trim().max(100).optional(),
    minPrice: price.optional(),
    maxPrice: price.optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
    page,
    limit,
  })
  // Hợp đồng API: minPrice > maxPrice thì báo VALIDATION_FAILED, không lặng lẽ trả danh sách rỗng
  .refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, {
    path: ['maxPrice'],
    message: 'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu',
  });

export const slugParams = z.object({
  slug: z.string().trim().min(1).max(180),
});

export const artisanListQuery = z.object({
  status: z.enum(['DRAFT', 'PUBLISHED', 'HIDDEN']).optional(),
  q: z.string().trim().max(100).optional(),
  page,
  limit,
});

// Các trường của ProductInput; tạo mới thì bắt buộc một số trường, sửa thì gửi trường nào đổi trường đó
const productFields = {
  name: z.string().trim().min(2, 'Tên sản phẩm ít nhất 2 ký tự').max(180),
  categoryId: z.int32().positive(),
  batchId: z.int32().positive().nullable(), // null = gỡ lô (chỉ được khi chưa đăng)
  description: optionalText(),
  material: optionalText(100),
  pattern: optionalText(100),
  color: optionalText(50),
  price: z.int().min(0, 'Giá không được âm').max(99999999999999),
  unit: z.enum(['MET', 'CHIEC', 'BO']),
  // Số lẻ được vì lụa bán theo mét; DECIMAL(10,2) nên 2 chữ số thập phân
  stockQty: z.number().min(0, 'Số lượng không được âm').max(99999999.99).multipleOf(0.01),
  isUnique: z.boolean(),
  coverImageId: z.int32().positive().nullable(),
  imageIds: z
    .array(z.int32().positive())
    .max(20, 'Tối đa 20 ảnh')
    .refine((ids) => new Set(ids).size === ids.length, 'Có ảnh bị lặp'),
  status: z.enum(['DRAFT', 'PUBLISHED', 'HIDDEN']),
};

export const createProductSchema = z.object({
  ...productFields,
  batchId: productFields.batchId.optional(),
  coverImageId: productFields.coverImageId.optional(),
  isUnique: productFields.isUnique.default(false),
  imageIds: productFields.imageIds.default([]),
  status: productFields.status.default('DRAFT'),
});

export const updateProductSchema = z.object(productFields).partial();
