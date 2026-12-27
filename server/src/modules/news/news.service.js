// Nghiệp vụ tin tức công khai: danh sách tin đã đăng (tin ghim lên đầu) và chi tiết một tin.
// Tin giúp hộ trong làng nắm giá nguyên liệu, lịch cắt điện, chính sách, sự kiện. Admin đăng tin ở module admin.
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';

// Dùng chung cho danh sách và chi tiết; admin dùng lại để trả NewsDetail
export const NEWS_SELECT = {
  id: true, slug: true, title: true, type: true, summary: true, isPinned: true, publishedAt: true,
  coverImage: { select: { mediumPath: true } },
};

// Tin ghim lên đầu, rồi mới nhất trước; thêm id để thứ tự cố định khi chuyển trang
export const NEWS_ORDER = [{ isPinned: 'desc' }, { publishedAt: { sort: 'desc', nulls: 'last' } }, { id: 'desc' }];

/**
 * Đổi bản ghi tin sang dạng NewsCard (có thêm content, status nếu đã chọn thì thành NewsDetail).
 * @param {{ coverImage: { mediumPath: string }|null }} row Bản ghi chọn bằng NEWS_SELECT.
 * @returns {object} NewsCard hoặc NewsDetail.
 */
export function toNewsDto({ coverImage, ...rest }) {
  // Ảnh bìa dùng bản 800 px: vừa thẻ tin trong danh sách vừa ảnh đầu bài, không phải tải bản 1600 px
  return { ...rest, coverUrl: coverImage?.mediumPath ?? null };
}

/**
 * Danh sách tin đã đăng cho trang tin tức công khai.
 * @param {{ type?: string, page: number, limit: number }} query
 * @returns {Promise<{ items: object[], total: number }>} Các NewsCard của trang hiện tại và tổng số.
 */
export async function listPublicNews({ type, page, limit }) {
  // Tin nháp và tin đã ẩn không bao giờ hiện ra ngoài
  const where = { status: 'PUBLISHED', ...(type && { type }) };
  const [rows, total] = await prisma.$transaction([
    prisma.news.findMany({ where, select: NEWS_SELECT, orderBy: NEWS_ORDER, skip: (page - 1) * limit, take: limit }),
    prisma.news.count({ where }),
  ]);
  return { items: rows.map(toNewsDto), total };
}

/**
 * Chi tiết một tin đã đăng.
 * @param {string} slug
 * @returns {Promise<object>} NewsDetail (kèm nội dung Markdown).
 * @throws {AppError} NOT_FOUND (404) khi không có tin hoặc tin chưa đăng / đã ẩn (không để lộ là tin có tồn tại).
 */
export async function getPublicNews(slug) {
  const row = await prisma.news.findFirst({
    where: { slug, status: 'PUBLISHED' },
    select: { ...NEWS_SELECT, content: true, status: true },
  });
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy tin');
  return toNewsDto(row);
}
