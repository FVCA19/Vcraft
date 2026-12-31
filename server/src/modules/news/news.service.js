// Nghiệp vụ tin tức: trang công khai (tin đã đăng, tin ghim lên đầu) và Admin tạo, sửa, đăng, ẩn, xóa tin.
// Tin giúp hộ trong làng nắm giá nguyên liệu, lịch cắt điện, chính sách, sự kiện. Route Admin nằm ở module admin.
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { uniqueSlug } from '../../utils/slugify.js';
import { assertOwnImages } from '../images/images.service.js';

// Dùng chung cho danh sách và chi tiết; admin dùng lại để trả NewsDetail
export const NEWS_SELECT = {
  id: true, slug: true, title: true, type: true, summary: true, isPinned: true, publishedAt: true,
  coverImage: { select: { mediumPath: true } },
};

// Tin ghim lên đầu, rồi mới nhất trước; thêm id để thứ tự cố định khi chuyển trang
// NewsDetail: thêm nội dung và trạng thái
const NEWS_DETAIL_SELECT = { ...NEWS_SELECT, content: true, status: true };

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
    select: NEWS_DETAIL_SELECT,
  });
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy tin');
  return toNewsDto(row);
}

// ===================== Admin quản lý tin =====================

/**
 * Lỗi 400 gắn vào một ô của form, để frontend báo đúng chỗ.
 * @param {string} field
 * @param {string} message
 * @returns {AppError}
 */
function fieldError(field, message) {
  return new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', { details: [{ field, message }] });
}

/**
 * Danh sách tin mọi trạng thái cho trang quản lý của Admin.
 * @param {{ status?: string, page: number, limit: number }} query
 * @returns {Promise<{ items: object[], total: number }>} Các NewsDetail của trang hiện tại và tổng số.
 */
export async function listAdminNews({ status, page, limit }) {
  const where = status ? { status } : {};
  const [rows, total] = await prisma.$transaction([
    prisma.news.findMany({ where, select: NEWS_DETAIL_SELECT, orderBy: NEWS_ORDER, skip: (page - 1) * limit, take: limit }),
    prisma.news.count({ where }),
  ]);
  return { items: rows.map(toNewsDto), total };
}

/**
 * Tạo tin mới. Không gửi `status` thì là nháp; đăng ngay thì ghi `publishedAt` là lúc này.
 * @param {number} adminId Admin đang đăng nhập (tác giả).
 * @param {{ title: string, type: string, content: string, summary?: string|null, coverImageId?: number|null,
 *   isPinned?: boolean, status?: string }} input
 * @returns {Promise<object>} NewsDetail vừa tạo.
 * @throws {AppError} VALIDATION_FAILED (400) khi ảnh bìa không phải do Admin này tải lên.
 */
export async function createNews(adminId, input) {
  if (input.coverImageId) await assertOwnImages(prisma, adminId, [input.coverImageId], 'coverImageId');
  const status = input.status ?? 'DRAFT';
  // slug sinh một lần từ tiêu đề, không đổi khi sửa tiêu đề, để link /tin-tuc/:slug đã chia sẻ không hỏng
  const slug = await uniqueSlug(input.title, async (s) => (await prisma.news.count({ where: { slug: s } })) > 0, 'tin-tuc');
  const row = await prisma.news.create({
    data: {
      ...input,
      slug,
      status,
      authorId: adminId,
      publishedAt: status === 'PUBLISHED' ? new Date() : null,
    },
    select: NEWS_DETAIL_SELECT,
  });
  return toNewsDto(row);
}

/**
 * Sửa, đăng hoặc ẩn tin; gửi trường nào thì đổi trường đó.
 * @param {number} adminId Admin đang đăng nhập (để kiểm tra ảnh bìa).
 * @param {number} id
 * @param {object} input Các trường cần đổi (như createNews, đều không bắt buộc).
 * @returns {Promise<object>} NewsDetail sau khi sửa.
 * @throws {AppError} NOT_FOUND (404) khi không có tin;
 *   VALIDATION_FAILED (400) khi đưa tin đã đăng về nháp hoặc ảnh bìa không phải do mình tải lên.
 */
export async function updateNews(adminId, id, input) {
  const current = await prisma.news.findUnique({ where: { id }, select: { status: true, publishedAt: true } });
  if (!current) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy tin');

  // Tin từng đăng chỉ được ẩn, không về nháp: nháp xóa cứng được, nên cho về nháp là mở đường
  // xóa cứng tin đã công khai (giống quy tắc của sản phẩm)
  if (input.status === 'DRAFT' && current.status !== 'DRAFT') {
    throw fieldError('status', 'Tin đã đăng không chuyển về nháp được, hãy chuyển sang ẩn');
  }
  if (input.coverImageId) await assertOwnImages(prisma, adminId, [input.coverImageId], 'coverImageId');

  const data = { ...input };
  // Ghi ngày đăng ở lần đăng đầu tiên; ẩn rồi đăng lại vẫn giữ ngày cũ, để tin cũ không nhảy lên đầu
  if (input.status === 'PUBLISHED' && !current.publishedAt) data.publishedAt = new Date();

  const row = await prisma.news.update({ where: { id }, data, select: NEWS_DETAIL_SELECT });
  return toNewsDto(row);
}

/**
 * Xóa tin nháp. Tin đã đăng hoặc đã ẩn không xóa được, chỉ chuyển ẩn.
 * @param {number} id
 * @returns {Promise<void>}
 * @throws {AppError} NOT_FOUND (404) khi không có tin; NEWS_NOT_DRAFT (409) khi tin không còn là nháp.
 */
export async function deleteNews(id) {
  // Kèm status trong điều kiện: nếu vừa có người đăng tin này thì không xóa nhầm
  const { count } = await prisma.news.deleteMany({ where: { id, status: 'DRAFT' } });
  if (count) return;
  const exists = await prisma.news.count({ where: { id } });
  if (!exists) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy tin');
  throw new AppError('NEWS_NOT_DRAFT', 409, 'Tin đã đăng, hãy chuyển sang ẩn thay vì xóa');
}
