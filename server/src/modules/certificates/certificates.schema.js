// Schema zod cho /api/artisan/certificates (theo CertificateInput trong openapi.yaml).
import { z } from 'zod';
import { optionalText, pastDate } from '../../utils/schemas.js';

export const createCertificateSchema = z.object({
  name: z.string().trim().min(2, 'Nhập tên chứng nhận').max(200),
  issuer: optionalText(200),
  issuedDate: pastDate().nullable().optional(),
  imageId: z.int32().positive().nullable().optional(), // null = không có ảnh chụp giấy
});

// Sửa: gửi trường nào thì đổi trường đó
export const updateCertificateSchema = createCertificateSchema.partial();
