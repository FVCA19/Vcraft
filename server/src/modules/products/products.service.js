// Nghiệp vụ sản phẩm: phần công khai (danh sách có lọc, giá trị bộ lọc, chi tiết) và phần nghệ nhân
// quản lý sản phẩm của xưởng mình (thêm, sửa, ẩn, xóa nháp).
// Sản phẩm chỉ để trưng bày, không bán lẻ online (Đề 2); khách đặt sỉ qua luồng báo giá.
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { assertOwnImages, toImageDto } from '../images/images.service.js';
import { uniqueSlug } from '../../utils/slugify.js';

// Công khai chỉ thấy sản phẩm đã đăng, và xưởng của chủ chưa bị Admin khóa
export const PUBLIC_PRODUCT_WHERE = { status: 'PUBLISHED', workshop: { owner: { status: 'ACTIVE' } } };

// Trường cần để dựng ProductCard (dạng gọn cho lưới: chỉ ảnh 400 px, không mô tả)
export const CARD_SELECT = {
  id: true,
  slug: true,
  name: true,
  price: true,
  unit: true,
  isUnique: true,
  coverImage: { select: { thumbPath: true } },
  workshop: { select: { id: true, slug: true, name: true, coverImage: { select: { thumbPath: true } } } },
  category: { select: { id: true, slug: true, name: true } },
};

const SORTS = {
  // Thêm id để hai sản phẩm cùng giá hoặc cùng lúc tạo không đổi chỗ khi chuyển trang
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  price_asc: [{ price: 'asc' }, { id: 'asc' }],
  price_desc: [{ price: 'desc' }, { id: 'desc' }],
};

/**
 * Đổi bản ghi lấy bằng CARD_SELECT sang dạng ProductCard của hợp đồng API.
 * @param {object} row
 * @returns {object} ProductCard.
 */
export function toProductCard({ coverImage, workshop, ...rest }) {
  const { coverImage: workshopCover, ...workshopRef } = workshop;
  return {
    ...rest,
    thumbUrl: coverImage?.thumbPath ?? null,
    workshop: { ...workshopRef, thumbUrl: workshopCover?.thumbPath ?? null },
  };
}

/**
 * Danh sách sản phẩm công khai có tìm kiếm, lọc, sắp xếp và phân trang.
 * @param {{ q?: string, category?: string, workshop?: string, color?: string, material?: string,
 *   minPrice?: number, maxPrice?: number, sort: string, page: number, limit: number }} query
 * @returns {Promise<{ items: object[], total: number }>} `items` theo dạng ProductCard.
 */
export async function listProducts({ q, category, workshop, color, material, minPrice, maxPrice, sort, page, limit }) {
  const where = {
    ...PUBLIC_PRODUCT_WHERE,
    // Màu, chất liệu so khớp cả chuỗi (giá trị lấy từ /facets) nhưng không phân biệt hoa thường
    ...(color && { color: { equals: color, mode: 'insensitive' } }),
    ...(material && { material: { equals: material, mode: 'insensitive' } }),
    ...(category && { category: { slug: category } }),
    ...(workshop && { workshop: { ...PUBLIC_PRODUCT_WHERE.workshop, slug: workshop } }),
    ...((minPrice !== undefined || maxPrice !== undefined) && { price: { gte: minPrice, lte: maxPrice } }),
    ...(q && {
      OR: ['name', 'material', 'pattern', 'color'].map((field) => ({
        [field]: { contains: q, mode: 'insensitive' },
      })),
    }),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy: SORTS[sort],
      skip: (page - 1) * limit,
      take: limit,
      select: CARD_SELECT,
    }),
    prisma.product.count({ where }),
  ]);
  return { items: rows.map(toProductCard), total };
}

/**
 * Lấy các giá trị khác nhau của một cột trong sản phẩm công khai, bỏ giá trị rỗng, sắp A→Z.
 * @param {'color'|'material'|'pattern'} field
 * @returns {Promise<string[]>}
 */
async function distinctValues(field) {
  const rows = await prisma.product.findMany({
    where: { ...PUBLIC_PRODUCT_WHERE, [field]: { not: null } },
    distinct: [field],
    select: { [field]: true },
  });
  return rows
    .map((row) => row[field])
    .filter((value) => value.trim() !== '')
    .sort((a, b) => a.localeCompare(b, 'vi'));
}

/**
 * Giá trị có sẵn để đổ vào bộ lọc của trang sản phẩm. Lấy từ dữ liệu thật thay vì gõ cứng,
 * nên nghệ nhân đăng màu mới thì bộ lọc tự có màu đó.
 * @returns {Promise<{ colors: string[], materials: string[], patterns: string[],
 *   priceRange: { min: number, max: number } }>} Chưa có sản phẩm nào thì priceRange là 0–0.
 */
export async function getFacets() {
  const [colors, materials, patterns, range] = await Promise.all([
    distinctValues('color'),
    distinctValues('material'),
    distinctValues('pattern'),
    prisma.product.aggregate({ where: PUBLIC_PRODUCT_WHERE, _min: { price: true }, _max: { price: true } }),
  ]);
  return {
    colors,
    materials,
    patterns,
    priceRange: { min: range._min.price?.toNumber() ?? 0, max: range._max.price?.toNumber() ?? 0 },
  };
}

/**
 * Các sản phẩm công khai khác cắt may từ cùng lô (một lô = một cây vải, dùng chung QR).
 * @param {number|null|undefined} batchId
 * @param {number} excludeId Sản phẩm đang xem, không đưa vào danh sách.
 * @returns {Promise<object[]>} Tối đa 12 ProductCard.
 */
async function findSameBatch(batchId, excludeId) {
  if (!batchId) return [];
  const rows = await prisma.product.findMany({
    where: { ...PUBLIC_PRODUCT_WHERE, batchId, id: { not: excludeId } },
    orderBy: { id: 'asc' },
    take: 12,
    select: CARD_SELECT,
  });
  return rows.map(toProductCard);
}

/**
 * Chi tiết sản phẩm công khai: ảnh theo thứ tự, thông tin, xưởng, lô (kèm code để mở trang QR)
 * và các sản phẩm khác cắt may từ cùng lô (một lô = một cây vải, dùng chung QR).
 * @param {string} slug
 * @returns {Promise<object>} Sản phẩm theo dạng ProductDetail.
 * @throws {AppError} NOT_FOUND (404) khi không có, chưa đăng, đã ẩn, hoặc xưởng bị khóa.
 */
export async function getProductBySlug(slug) {
  const row = await prisma.product.findFirst({
    where: { ...PUBLIC_PRODUCT_WHERE, slug },
    select: {
      ...CARD_SELECT,
      description: true,
      material: true,
      pattern: true,
      color: true,
      stockQty: true,
      images: { orderBy: { sortOrder: 'asc' }, select: { image: true } },
      batch: { select: { id: true, code: true, name: true, status: true } },
    },
  });
  // Nháp và đã ẩn trả 404 như không tồn tại, để không lộ sản phẩm chưa công bố
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy sản phẩm');

  const { images, batch, description, material, pattern, color, stockQty, ...card } = row;
  const sameBatch = await findSameBatch(batch?.id, row.id);

  return {
    ...toProductCard(card),
    description,
    material,
    pattern,
    color,
    stockQty,
    images: images.map((link) => toImageDto(link.image)),
    batch,
    sameBatch,
  };
}

// =====================================================================
// Phần nghệ nhân: /api/artisan/products
// =====================================================================

// Trường cần để dựng ArtisanProduct (dữ liệu đổ vào form sửa)
const ARTISAN_SELECT = {
  ...CARD_SELECT,
  description: true,
  material: true,
  pattern: true,
  color: true,
  stockQty: true,
  status: true,
  categoryId: true,
  batchId: true,
  coverImageId: true,
  images: { orderBy: { sortOrder: 'asc' }, select: { image: true } },
  batch: { select: { id: true, code: true, name: true, status: true } },
};

/**
 * Đổi bản ghi lấy bằng ARTISAN_SELECT sang dạng ArtisanProduct của hợp đồng API.
 * @param {object} row
 * @returns {object} ArtisanProduct (chưa có sameBatch).
 */
function toArtisanProduct({ images, ...rest }) {
  const { description, material, pattern, color, stockQty, status, categoryId, batchId, coverImageId, batch,
    ...card } = rest;
  return {
    ...toProductCard(card),
    description,
    material,
    pattern,
    color,
    stockQty,
    images: images.map((link) => toImageDto(link.image)),
    batch,
    status,
    categoryId,
    batchId,
    coverImageId,
    imageIds: images.map((link) => link.image.id),
  };
}

/**
 * Tìm sản phẩm thuộc xưởng của mình.
 * @param {number} workshopId
 * @param {number} id
 * @returns {Promise<object>} Bản ghi theo ARTISAN_SELECT.
 * @throws {AppError} NOT_FOUND (404) khi không có hoặc là của xưởng khác (không trả 403 để không lộ dữ liệu).
 */
async function findOwnProduct(workshopId, id) {
  const row = await prisma.product.findFirst({ where: { id, workshopId }, select: ARTISAN_SELECT });
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy sản phẩm');
  return row;
}

/**
 * Lỗi 400 cho một ô cụ thể, để giao diện hiện ngay dưới ô đó.
 * @param {string} field
 * @param {string} message
 * @returns {AppError}
 */
function fieldError(field, message) {
  return new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', { details: [{ field, message }] });
}

/**
 * Kiểm tra và tính dữ liệu cuối cùng của sản phẩm sau khi áp các trường gửi lên lên bản hiện tại.
 * Dùng chung cho tạo mới (`current` rỗng) và sửa.
 * @param {{ id: number, workshopId: number }} user
 * @param {object} input Các trường gửi lên (đã qua zod).
 * @param {{ status?: string, batchId?: number|null, coverImageId?: number|null, imageIds?: number[] }} current
 * @returns {Promise<{ coverImageId: number|null }>} Ảnh đại diện cuối cùng.
 * @throws {AppError} VALIDATION_FAILED (400): danh mục, lô, ảnh không hợp lệ, ảnh đại diện không nằm
 *   trong imageIds, hoặc đưa sản phẩm đã đăng về nháp. PRODUCT_NEEDS_BATCH (409): đăng mà chưa có lô hợp lệ.
 */
async function resolveProduct(user, input, current) {
  if (input.categoryId !== undefined && !(await prisma.category.count({ where: { id: input.categoryId } }))) {
    throw fieldError('categoryId', 'Danh mục không tồn tại');
  }
  if (input.batchId) {
    const own = await prisma.batch.count({ where: { id: input.batchId, workshopId: user.workshopId } });
    if (!own) throw fieldError('batchId', 'Lô không tồn tại hoặc không thuộc xưởng của bạn');
  }
  if (input.imageIds) await assertOwnImages(prisma, user.id, input.imageIds, 'imageIds');

  // Sản phẩm từng trưng bày chỉ được ẩn, không quay về nháp: nháp xóa cứng được, nên cho về nháp
  // là mở đường xóa cứng sản phẩm đã đăng (schema: sản phẩm ẩn bằng status, không xóa cứng)
  if (input.status === 'DRAFT' && current.status && current.status !== 'DRAFT') {
    throw fieldError('status', 'Sản phẩm đã đăng không chuyển về nháp được, hãy chuyển sang ẩn');
  }

  // Ảnh đại diện phải là một trong các ảnh của sản phẩm. Không gửi coverImageId thì giữ ảnh cũ nếu còn,
  // không thì lấy ảnh đầu tiên, để lưới sản phẩm luôn có ảnh khi sản phẩm có ảnh
  const imageIds = input.imageIds ?? current.imageIds ?? [];
  let coverImageId;
  if (input.coverImageId !== undefined) {
    if (input.coverImageId !== null && !imageIds.includes(input.coverImageId)) {
      throw fieldError('coverImageId', 'Ảnh đại diện phải nằm trong danh sách ảnh của sản phẩm');
    }
    coverImageId = input.coverImageId;
  } else {
    coverImageId = imageIds.includes(current.coverImageId) ? current.coverImageId : (imageIds[0] ?? null);
  }

  // Đề 4.1: sản phẩm công khai phải truy được nguồn gốc. Kiểm tra khi vừa chuyển sang PUBLISHED
  // hoặc khi đổi lô của sản phẩm đang đăng
  const status = input.status ?? current.status ?? 'DRAFT';
  if (status === 'PUBLISHED' && (input.status === 'PUBLISHED' || input.batchId !== undefined)) {
    const batchId = input.batchId !== undefined ? input.batchId : current.batchId;
    const hasJournal = batchId && (await prisma.batchMilestone.count({ where: { batchId } })) > 0;
    if (!hasJournal) {
      throw new AppError(
        'PRODUCT_NEEDS_BATCH',
        409,
        'Sản phẩm cần gắn với một lô của xưởng đã có ít nhất một mốc nhật ký trước khi đăng',
      );
    }
  }
  return { coverImageId };
}

/**
 * Danh sách sản phẩm của xưởng mình, mọi trạng thái, mới sửa trước.
 * @param {number} workshopId
 * @param {{ status?: string, q?: string, page: number, limit: number }} query
 * @returns {Promise<{ items: object[], total: number }>} `items` theo dạng ArtisanProduct (không kèm sameBatch,
 *   để bảng quản lý tải nhanh; sameBatch có ở GET /api/artisan/products/:id).
 */
export async function listOwnProducts(workshopId, { status, q, page, limit }) {
  const where = {
    workshopId,
    status,
    ...(q && { name: { contains: q, mode: 'insensitive' } }),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: ARTISAN_SELECT,
    }),
    prisma.product.count({ where }),
  ]);
  return { items: rows.map(toArtisanProduct), total };
}

/**
 * Chi tiết sản phẩm của xưởng mình, để đổ vào form sửa.
 * @param {number} workshopId
 * @param {number} id
 * @returns {Promise<object>} ArtisanProduct.
 * @throws {AppError} NOT_FOUND (404) khi không phải sản phẩm của xưởng mình.
 */
export async function getOwnProduct(workshopId, id) {
  const product = toArtisanProduct(await findOwnProduct(workshopId, id));
  return { ...product, sameBatch: await findSameBatch(product.batchId, product.id) };
}

/**
 * Tạo sản phẩm cho xưởng mình, mặc định DRAFT. `slug` sinh từ tên một lần, không đổi khi sửa tên.
 * @param {{ id: number, workshopId: number }} user
 * @param {object} input Đã qua createProductSchema.
 * @returns {Promise<object>} ArtisanProduct vừa tạo.
 * @throws {AppError} VALIDATION_FAILED (400), PRODUCT_NEEDS_BATCH (409): xem resolveProduct.
 */
export async function createProduct(user, input) {
  const { coverImageId } = await resolveProduct(user, input, {});
  const { imageIds, ...fields } = input;

  const slug = await uniqueSlug(
    input.name,
    async (s) => (await prisma.product.count({ where: { slug: s } })) > 0,
    'san-pham',
  );
  const row = await prisma.product.create({
    data: {
      ...fields,
      coverImageId,
      slug,
      workshopId: user.workshopId,
      images: { create: imageIds.map((imageId, sortOrder) => ({ imageId, sortOrder })) },
    },
    select: { id: true },
  });
  return getOwnProduct(user.workshopId, row.id);
}

/**
 * Sửa sản phẩm của xưởng mình; gửi trường nào đổi trường đó. Gửi `imageIds` thì thay cả danh sách ảnh
 * theo đúng thứ tự gửi lên.
 * @param {{ id: number, workshopId: number }} user
 * @param {number} id
 * @param {object} input Đã qua updateProductSchema.
 * @returns {Promise<object>} ArtisanProduct sau khi sửa.
 * @throws {AppError} NOT_FOUND (404) khi không phải sản phẩm của xưởng mình;
 *   VALIDATION_FAILED (400), PRODUCT_NEEDS_BATCH (409): xem resolveProduct.
 */
export async function updateProduct(user, id, input) {
  const current = toArtisanProduct(await findOwnProduct(user.workshopId, id));
  const { coverImageId } = await resolveProduct(user, input, current);
  const { imageIds, ...fields } = input;

  await prisma.product.update({
    where: { id },
    data: {
      ...fields,
      coverImageId,
      ...(imageIds && {
        images: {
          deleteMany: {},
          create: imageIds.map((imageId, sortOrder) => ({ imageId, sortOrder })),
        },
      }),
    },
  });
  return getOwnProduct(user.workshopId, id);
}

/**
 * Xóa hẳn một sản phẩm nháp của xưởng mình. Sản phẩm đã đăng hoặc đã ẩn thì không xóa,
 * chỉ chuyển HIDDEN, vì khách có thể đã lưu link hoặc thấy sản phẩm qua trang QR.
 * @param {{ workshopId: number }} user
 * @param {number} id
 * @returns {Promise<void>}
 * @throws {AppError} NOT_FOUND (404) khi không phải sản phẩm của xưởng mình;
 *   PRODUCT_NOT_DRAFT (409) khi sản phẩm không còn là nháp.
 */
export async function deleteProduct(user, id) {
  const product = await findOwnProduct(user.workshopId, id);
  if (product.status !== 'DRAFT') {
    throw new AppError('PRODUCT_NOT_DRAFT', 409, 'Sản phẩm đã đăng, hãy chuyển sang ẩn thay vì xóa');
  }
  // Kèm status trong điều kiện: nếu vừa có người đăng sản phẩm này thì không xóa nhầm
  const { count } = await prisma.product.deleteMany({ where: { id, workshopId: user.workshopId, status: 'DRAFT' } });
  if (!count) {
    throw new AppError('PRODUCT_NOT_DRAFT', 409, 'Sản phẩm đã đăng, hãy chuyển sang ẩn thay vì xóa');
  }
}
