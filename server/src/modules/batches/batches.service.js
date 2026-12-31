// Nghiệp vụ lô sản xuất. Chỉ công bố thông tin xưởng và sản phẩm được phép hiển thị.
import QRCode from 'qrcode';
import { baseUrl } from '../../utils/network.js';
import { randomBytes } from 'node:crypto';
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { toImageDto } from '../images/images.service.js';

export const stages = Object.entries({
  NHAP_TO: 'Nhập tơ', XU_LY_TO: 'Xử lý tơ', NHUOM_SOI: 'Nhuộm sợi',
  MAC_CUI: 'Mắc cửi', DET: 'Dệt lụa', HOAN_THIEN: 'Hoàn thiện',
  THANH_PHAM: 'Thành phẩm', KHAC: 'Khác',
}).map(([stage, defaultTitle]) => ({ stage, defaultTitle }));

const card = { id: true, name: true, slug: true, coverImage: { select: { thumbPath: true } } };
export const include = {
  workshop: { select: card }, coverImage: true,
  milestones: {
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: { images: { orderBy: { sortOrder: 'asc' }, include: { image: true } } },
  },
  products: {
    where: { status: 'PUBLISHED' },
    select: { ...card, price: true, unit: true, isUnique: true },
  },
};

/**
 * Chuyển bản ghi sang BatchDetail, loại đường dẫn ảnh gốc.
 * @param {object} row Lô kèm các quan hệ.
 * @returns {object} Dữ liệu công khai.
 */
export function detail(row) {
  const { id, name, slug, coverImage } = row.workshop;
  const workshop = { id, name, slug, thumbUrl: coverImage?.thumbPath ?? null };
  return {
    id: row.id, name: row.name, code: row.code, status: row.status, workshop,
    material: row.material, pattern: row.pattern, lengthM: row.lengthM, story: row.story,
    startedOn: row.startedOn.toISOString().slice(0, 10),
    completedOn: row.completedOn?.toISOString().slice(0, 10) ?? null,
    coverImage: row.coverImage && toImageDto(row.coverImage),
    milestones: row.milestones.map(({ id, stage, title, description, happenedOn, sortOrder, images }) => ({
      id, stage, title, description, happenedOn: happenedOn.toISOString().slice(0, 10), sortOrder,
      images: images.map(link => toImageDto(link.image)),
    })),
    products: row.products.map(({ coverImage, ...product }) => ({
      ...product, workshop, thumbUrl: coverImage?.thumbPath ?? null,
    })),
  };
}

/**
 * Tra cứu theo mã, giới hạn theo xưởng khi mở trang quản lý.
 * @param {string} code Mã lô.
 * @param {number} [workshopId] Xưởng đang đăng nhập.
 * @returns {Promise<object>} Chi tiết lô.
 * @throws NOT_FOUND nếu sai mã hoặc khác xưởng.
 */
export async function getBatch(code, workshopId) {
  const row = await prisma.batch.findUnique({ where: { code, workshopId }, include });
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy lô');
  return detail(row);
}

/**
 * Liệt kê lô mới nhất của xưởng.
 * @param {number} workshopId Xưởng hiện tại.
 * @param {object} query Bộ lọc và phân trang.
 * @returns {Promise<object>} Dữ liệu và tổng số lô.
 */
export async function listBatches(workshopId, { page, limit, status }) {
  const where = { workshopId, status };
  const [rows, total] = await prisma.$transaction([
    prisma.batch.findMany({ where, include, orderBy: { id: 'desc' }, skip: (page - 1) * limit, take: limit }),
    prisma.batch.count({ where }),
  ]);
  return { data: rows.map(detail), meta: { page, limit, total } };
}

/**
 * Tạo hoặc sửa lô của chính nghệ nhân, kiểm tra ảnh và mốc trong cùng giao dịch.
 * @param {object} user Nghệ nhân đã duyệt.
 * @param {object} input Các trường đã qua Zod.
 * @param {string} [code] Mã lô khi sửa.
 * @returns {Promise<object>} Chi tiết mới nhất.
 * @throws NOT_FOUND, BATCH_LOCKED, FORBIDDEN hoặc VALIDATION_FAILED.
 */
export async function saveBatch({ id, workshopId }, input, code) {
  return prisma.$transaction(async tx => {
    if (code) {
      await tx.$queryRaw`SELECT id FROM batches WHERE code = ${code} AND workshop_id = ${workshopId} FOR UPDATE`;
      const batch = await tx.batch.findUnique({
        where: { code, workshopId },
        select: { status: true, milestones: { take: 1, orderBy: { happenedOn: 'asc' }, select: { happenedOn: true } } },
      });
      if (!batch) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy lô');
      if (batch.status !== 'IN_PROGRESS') throw new AppError('BATCH_LOCKED', 409, 'Lô đã hoàn thành');
      if (input.startedOn > batch.milestones[0]?.happenedOn) {
        throw new AppError('VALIDATION_FAILED', 400, 'Ngày bắt đầu không hợp lệ', {
          details: [{ field: 'startedOn', message: 'Không được sau mốc đầu tiên' }],
        });
      }
    }
    if (input.coverImageId && !await tx.image.count({ where: { id: input.coverImageId, uploaderId: id } })) {
      throw new AppError('FORBIDDEN', 403, 'Chỉ được dùng ảnh của mình');
    }
    if (!code) {
      const data = { ...input, workshopId, status: 'IN_PROGRESS', code: 'VP-' + randomBytes(5).toString('hex').toUpperCase() };
      return detail(await tx.batch.create({ data, include }));
    }
    const where = { code, workshopId, status: 'IN_PROGRESS' };
    const result = await tx.batch.updateMany({ where, data: input });
    if (!result.count) throw new AppError('BATCH_LOCKED', 409, 'Lô đã hoàn thành');
    return detail(await tx.batch.findUniqueOrThrow({ where: { code }, include }));
  });
}

/** Vẽ QR cho đường dẫn truy xuất của lô tồn tại. */
export async function renderQr(code, { format, size }) {
  const batch = await getBatch(code);
  const url = baseUrl + '/lo/' + batch.code;
  const options = { width: size, margin: 4 };
  if (format === 'svg') {
    return { type: 'image/svg+xml', data: await QRCode.toString(url, { ...options, type: 'svg' }) };
  }
  return { type: 'image/png', data: await QRCode.toBuffer(url, options) };
}
