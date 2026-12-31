// Nghiệp vụ xưởng: phần công khai (danh sách, ghim bản đồ, hồ sơ, Đề 4.3) và phần nghệ nhân tự sửa xưởng mình.
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { assertOwnImages, toImageDto } from '../images/images.service.js';
import { toCertificateDto } from '../certificates/certificates.service.js';

// Xưởng của nghệ nhân bị Admin khóa thì ẩn khỏi mọi API công khai (hợp đồng API, mục Xưởng)
const PUBLIC_WHERE = { owner: { status: 'ACTIVE' } };

const CATEGORY_REF = { select: { category: { select: { id: true, slug: true, name: true } } } };

/**
 * Đổi danh sách bảng nối workshop_categories thành mảng CategoryRef gọn `{ id, slug, name }`.
 * @param {Array<{ category: { id: number, slug: string, name: string } }>} links
 * @returns {Array<{ id: number, slug: string, name: string }>}
 */
function toCategoryRefs(links) {
  return links.map(({ category: { id, slug, name } }) => ({ id, slug, name }));
}

/**
 * Danh sách xưởng công khai, có tìm kiếm, lọc và phân trang.
 * @param {{ q?: string, category?: string, openForVisit?: boolean, page: number, limit: number }} query
 * @returns {Promise<{ items: object[], total: number }>} `items` theo dạng WorkshopCard.
 */
export async function listWorkshops({ q, category, openForVisit, page, limit }) {
  const where = {
    ...PUBLIC_WHERE,
    isOpenForVisit: openForVisit,
    // Tìm không phân biệt hoa thường trên tên, khẩu hiệu và địa chỉ (ví dụ gõ "ngõ 8")
    ...(q && {
      OR: ['name', 'tagline', 'address'].map((field) => ({
        [field]: { contains: q, mode: 'insensitive' },
      })),
    }),
    // Slug danh mục không tồn tại thì trả danh sách rỗng, không báo lỗi, giống một bộ lọc không có kết quả
    ...(category && { categories: { some: { category: { slug: category } } } }),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.workshop.findMany({
      where,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        slug: true,
        name: true,
        tagline: true,
        address: true,
        isOpenForVisit: true,
        coverImage: { select: { thumbPath: true } },
        categories: { ...CATEGORY_REF, orderBy: { category: { sortOrder: 'asc' } } },
      },
    }),
    prisma.workshop.count({ where }),
  ]);

  const items = rows.map(({ coverImage, categories, ...rest }) => ({
    ...rest,
    thumbUrl: coverImage?.thumbPath ?? null,
    categories: toCategoryRefs(categories),
  }));
  return { items, total };
}

/**
 * Dữ liệu gọn cho ghim bản đồ làng nghề: mọi xưởng công khai, không phân trang
 * (làng chỉ vài chục xưởng, bản đồ cần đủ ghim một lần).
 * @returns {Promise<Array<{ slug: string, name: string, tagline: string|null, lat: number, lng: number,
 *   isOpenForVisit: boolean, visitHours: string|null, thumbUrl: string|null }>>}
 */
export async function listMapPins() {
  const rows = await prisma.workshop.findMany({
    where: PUBLIC_WHERE,
    orderBy: { id: 'asc' },
    select: {
      slug: true,
      name: true,
      tagline: true,
      latitude: true,
      longitude: true,
      isOpenForVisit: true,
      visitHours: true,
      coverImage: { select: { thumbPath: true } },
    },
  });

  return rows.map(({ latitude, longitude, coverImage, ...rest }) => ({
    ...rest,
    // CSDL lưu latitude/longitude; API dùng lat/lng cho gọn, đúng tên Leaflet dùng
    lat: latitude.toNumber(),
    lng: longitude.toNumber(),
    thumbUrl: coverImage?.thumbPath ?? null,
  }));
}

// Trường cần để dựng WorkshopDetail; dùng chung cho hồ sơ công khai và trang sửa của nghệ nhân
const DETAIL_SELECT = {
  id: true,
  slug: true,
  name: true,
  tagline: true,
  story: true,
  foundedYear: true,
  generation: true,
  address: true,
  latitude: true,
  longitude: true,
  phone: true,
  isOpenForVisit: true,
  visitHours: true,
  visitExperiences: true,
  coverImage: true,
  images: {
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: { caption: true, image: true },
  },
  certificates: {
    orderBy: [{ issuedDate: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
    select: { id: true, name: true, issuer: true, issuedDate: true, image: true },
  },
  categories: { ...CATEGORY_REF, orderBy: { category: { sortOrder: 'asc' } } },
};

/**
 * Đổi bản ghi lấy bằng DETAIL_SELECT sang dạng WorkshopDetail của hợp đồng API.
 * @param {object} row
 * @returns {object} WorkshopDetail.
 */
function toWorkshopDetail({ latitude, longitude, coverImage, images, certificates, categories, ...rest }) {
  return {
    ...rest,
    lat: latitude.toNumber(),
    lng: longitude.toNumber(),
    coverImage: coverImage ? toImageDto(coverImage) : null,
    images: images.map(({ caption, image }) => ({ image: toImageDto(image), caption })),
    certificates: certificates.map(toCertificateDto),
    categories: toCategoryRefs(categories),
  };
}

/**
 * Hồ sơ đầy đủ một xưởng: câu chuyện, ảnh theo thứ tự hiển thị, chứng nhận, danh mục.
 * Sản phẩm không kèm ở đây; frontend lấy riêng qua /api/products?workshop=:slug để phân trang.
 * @param {string} slug
 * @returns {Promise<object>} Xưởng theo dạng WorkshopDetail.
 * @throws {AppError} NOT_FOUND (404) khi không có xưởng hoặc chủ xưởng đã bị khóa.
 */
export async function getWorkshopBySlug(slug) {
  const row = await prisma.workshop.findFirst({ where: { ...PUBLIC_WHERE, slug }, select: DETAIL_SELECT });
  // Xưởng bị khóa trả 404 như không tồn tại, không tiết lộ là có xưởng đó
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy xưởng');
  return toWorkshopDetail(row);
}

/**
 * Xưởng của nghệ nhân đang đăng nhập, để đổ vào trang sửa hồ sơ.
 * @param {number} workshopId Lấy từ `req.user.workshopId` (requireActiveArtisan đã kiểm tra).
 * @returns {Promise<object>} WorkshopDetail.
 */
export async function getOwnWorkshop(workshopId) {
  return toWorkshopDetail(
    await prisma.workshop.findUniqueOrThrow({ where: { id: workshopId }, select: DETAIL_SELECT }),
  );
}

/**
 * Kiểm tra mọi id danh mục đều tồn tại.
 * @param {number[]} categoryIds Không trùng nhau.
 * @returns {Promise<void>}
 * @throws {AppError} VALIDATION_FAILED (400) khi có danh mục không tồn tại.
 */
async function assertCategoriesExist(categoryIds) {
  if (categoryIds.length === 0) return;
  const found = await prisma.category.count({ where: { id: { in: categoryIds } } });
  if (found !== categoryIds.length) {
    throw new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', {
      details: [{ field: 'categoryIds', message: 'Có danh mục không tồn tại' }],
    });
  }
}

/**
 * Nghệ nhân sửa hồ sơ xưởng mình; gửi trường nào thì đổi trường đó. `slug` không bao giờ đổi,
 * kể cả khi đổi tên, để link cũ và mã QR đã in vẫn mở được.
 * @param {{ id: number, workshopId: number }} user `req.user` sau requireActiveArtisan.
 * @param {object} input Đã qua updateWorkshopSchema (lat/lng đi theo cặp, categoryIds không trùng).
 * @returns {Promise<object>} WorkshopDetail sau khi sửa.
 * @throws {AppError} VALIDATION_FAILED (400) khi ảnh bìa không phải do mình tải lên hoặc danh mục không tồn tại.
 */
export async function updateOwnWorkshop(user, input) {
  const { lat, lng, categoryIds, ...fields } = input;
  if (fields.coverImageId) await assertOwnImages(prisma, user.id, [fields.coverImageId], 'coverImageId');
  if (categoryIds) await assertCategoriesExist(categoryIds);

  await prisma.workshop.update({
    where: { id: user.workshopId },
    data: {
      ...fields,
      ...(lat !== undefined && { latitude: lat, longitude: lng }),
      // Danh mục quyết định xưởng nhận thông báo báo giá nào, nên thay cả danh sách cho đúng ý nghệ nhân
      ...(categoryIds && {
        categories: { deleteMany: {}, create: categoryIds.map((categoryId) => ({ categoryId })) },
      }),
    },
  });
  return getOwnWorkshop(user.workshopId);
}

/**
 * Thay cả thư viện ảnh xưởng bằng danh sách mới, theo đúng thứ tự gửi lên. Gửi cả danh sách một lần
 * giúp giao diện kéo thả sắp xếp đơn giản: không cần API riêng cho thêm, xóa, đổi chỗ.
 * @param {{ id: number, workshopId: number }} user
 * @param {Array<{ imageId: number, caption?: string|null }>} items Không trùng imageId, tối đa 30.
 * @returns {Promise<object>} WorkshopDetail sau khi thay.
 * @throws {AppError} VALIDATION_FAILED (400) khi có ảnh không phải do mình tải lên.
 */
export async function replaceWorkshopImages(user, items) {
  await assertOwnImages(prisma, user.id, items.map((item) => item.imageId), 'imageId');
  // Xóa cũ và thêm mới trong một transaction: lỗi giữa chừng thì thư viện ảnh vẫn như cũ
  await prisma.$transaction([
    prisma.workshopImage.deleteMany({ where: { workshopId: user.workshopId } }),
    prisma.workshopImage.createMany({
      data: items.map((item, index) => ({
        workshopId: user.workshopId,
        imageId: item.imageId,
        caption: item.caption ?? null,
        sortOrder: index,
      })),
    }),
  ]);
  return getOwnWorkshop(user.workshopId);
}
