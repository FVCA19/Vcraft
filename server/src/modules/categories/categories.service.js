// Nghiệp vụ danh mục sản phẩm: danh sách công khai và Admin thêm, sửa danh mục (route Admin nằm ở module admin).
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { uniqueSlug } from '../../utils/slugify.js';

const CATEGORY_SELECT = { id: true, name: true, slug: true, defaultUnit: true, sortOrder: true };

/**
 * Lấy toàn bộ danh mục, sắp theo `sortOrder` để menu và bộ lọc hiện đúng thứ tự Admin đặt.
 * Danh mục ít (vài chục) nên không phân trang.
 * @returns {Promise<Array<{ id: number, name: string, slug: string, defaultUnit: string, sortOrder: number }>>}
 */
export async function listCategories() {
  return prisma.category.findMany({
    // Sắp thêm theo id để hai danh mục cùng sortOrder không đổi chỗ giữa các lần gọi
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: CATEGORY_SELECT,
  });
}

/**
 * Admin thêm danh mục. `slug` sinh từ tên (trùng thì thêm "-2"), dùng cho đường dẫn /danh-muc/:slug.
 * @param {{ name: string, defaultUnit: 'MET'|'CHIEC'|'BO', sortOrder?: number }} input
 * @returns {Promise<object>} Category vừa tạo.
 */
export async function createCategory(input) {
  const slug = await uniqueSlug(
    input.name,
    async (s) => (await prisma.category.count({ where: { slug: s } })) > 0,
    'danh-muc',
  );
  return prisma.category.create({ data: { ...input, slug }, select: CATEGORY_SELECT });
}

/**
 * Admin sửa danh mục; gửi trường nào thì đổi trường đó. `slug` không đổi khi sửa tên,
 * để link /danh-muc/:slug và bộ lọc ?category=... đã lưu không bị hỏng.
 * @param {number} id
 * @param {{ name?: string, defaultUnit?: string, sortOrder?: number }} input
 * @returns {Promise<object>} Category sau khi sửa.
 * @throws {AppError} NOT_FOUND (404) khi không có danh mục.
 */
export async function updateCategory(id, input) {
  const exists = await prisma.category.count({ where: { id } });
  if (!exists) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy danh mục');
  return prisma.category.update({ where: { id }, data: input, select: CATEGORY_SELECT });
}
