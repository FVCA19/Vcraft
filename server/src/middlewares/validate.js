// Middleware validate dữ liệu gửi lên bằng schema zod; sai thì trả 400 VALIDATION_FAILED kèm `details`.
import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

// Câu báo lỗi mặc định của zod bằng tiếng Việt
z.config(z.locales.vi());

/**
 * Tạo middleware kiểm tra body, query, params theo schema zod.
 * Dữ liệu đã kiểm tra (đã ép kiểu, đã bỏ trường thừa) nằm ở `req.validated.body`,
 * `req.validated.query`, `req.validated.params`; controller đọc từ đây.
 * Không ghi đè `req.query` vì Express 5 không cho gán lại thuộc tính này.
 * @param {{ body?: z.ZodType, query?: z.ZodType, params?: z.ZodType }} schemas
 * @returns {import('express').RequestHandler}
 * @throws {AppError} VALIDATION_FAILED (400) khi dữ liệu sai, `details` liệt kê từng trường.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const details = [];
    req.validated = {};

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (result.success) {
        req.validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ field: issue.path.join('.') || part, message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      throw new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', { details });
    }
    next();
  };
}
