// Nghiệp vụ danh mục sản phẩm (phần công khai). Thêm, sửa danh mục nằm ở module admin (tuần 3).
import { prisma } from '../../utils/prisma.js';

/**
 * Lấy toàn bộ danh mục, sắp theo `sortOrder` để menu và bộ lọc hiện đúng thứ tự Admin đặt.
 * Danh mục ít (vài chục) nên không phân trang.
 * @returns {Promise<Array<{ id: number, name: string, slug: string, defaultUnit: string, sortOrder: number }>>}
 */
export async function listCategories() {
  return prisma.category.findMany({
    // Sắp thêm theo id để hai danh mục cùng sortOrder không đổi chỗ giữa các lần gọi
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true, slug: true, defaultUnit: true, sortOrder: true },
  });
}
