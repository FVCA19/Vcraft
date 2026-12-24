// Quản lý nháp của khách và gửi yêu cầu cho các xưởng đúng danh mục.
import { randomBytes } from 'node:crypto';
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { notifyMany } from '../../utils/notify.js';
import { toImageDto } from '../images/images.service.js';

const summaryFields = {
  code: true, title: true, quantity: true, unit: true, neededBy: true, biddingClosesAt: true,
  status: true, version: true, createdAt: true, category: { select: { id: true, slug: true, name: true } },
  _count: { select: { bids: true } },
};

/**
 * Chuẩn hóa ngày và số giá chào trong danh sách của chủ yêu cầu.
 * @param {object} row Yêu cầu từ Prisma.
 * @returns {object} Tóm tắt báo giá.
 */
function summary({ _count, neededBy, ...row }) {
  return { ...row, neededBy: neededBy.toISOString().slice(0, 10), bidCount: _count.bids };
}

/**
 * Lấy danh sách yêu cầu riêng của khách.
 * @param {number} buyerId Khách đã đăng nhập.
 * @param {object} query Bộ lọc.
 * @returns {Promise<object>} Danh sách và phân trang.
 */
export async function list(buyerId, { status, page, limit }) {
  const where = { buyerId, status };
  const [rows, total] = await prisma.$transaction([
    prisma.quoteRequest.findMany({ where, select: summaryFields, orderBy: { id: 'desc' },
      take: limit, skip: (page - 1) * limit }),
    prisma.quoteRequest.count({ where }),
  ]);
  return { data: rows.map(summary), meta: { page, limit, total } };
}

/**
 * Trả chi tiết ngay sau khi lưu nháp hoặc gửi, trước khi có giá chào.
 * @param {object} tx Giao dịch hiện tại.
 * @param {number} id Yêu cầu vừa tạo hoặc sửa.
 * @returns {Promise<object>} Dữ liệu dành cho chủ yêu cầu.
 */
async function detail(tx, id) {
  const { images, statusHistory, ...row } = await tx.quoteRequest.findUniqueOrThrow({
    where: { id }, select: {
      ...summaryFields, description: true, budgetMax: true, deliveryAddress: true, acceptedBidId: true,
      buyer: { select: { fullName: true, phone: true, email: true } },
      images: { include: { image: true }, orderBy: { imageId: 'asc' } },
      statusHistory: { orderBy: { id: 'asc' }, select: {
        fromStatus: true, toStatus: true, note: true, createdAt: true, actor: { select: { fullName: true } },
      } },
    },
  });
  return { ...summary(row), viewerRole: 'OWNER', bids: [], batches: [],
    images: images.map(link => toImageDto(link.image)),
    history: statusHistory.map(({ actor, ...entry }) => ({ ...entry, actorName: actor?.fullName ?? null })),
  };
}

/**
 * Khóa nháp theo chủ sở hữu để tránh gửi trùng hoặc sửa trong lúc gửi.
 * @param {object} tx Giao dịch.
 * @param {number} buyerId Chủ yêu cầu.
 * @param {string} code Mã báo giá.
 * @param {number} [version] Phiên bản bên giao diện.
 * @returns {Promise<object>} Bản nháp.
 * @throws NOT_FOUND, QUOTE_VERSION_CONFLICT hoặc QUOTE_INVALID_STATE.
 */
async function lockDraft(tx, buyerId, code, version) {
  const [row] = await tx.$queryRaw`SELECT id FROM quote_requests
    WHERE code = ${code} AND buyer_id = ${buyerId} FOR UPDATE`;
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy yêu cầu');
  const draft = await tx.quoteRequest.findUniqueOrThrow({ where: { id: row.id } });
  if (version !== undefined && draft.version !== version) {
    throw new AppError('QUOTE_VERSION_CONFLICT', 409, 'Yêu cầu đã thay đổi', {
      current: { version: draft.version, status: draft.status },
    });
  }
  if (draft.status !== 'DRAFT') throw new AppError('QUOTE_INVALID_STATE', 409, 'Yêu cầu đã rời trạng thái nháp');
  return draft;
}

/**
 * So sánh hạn nhận giá với đầu ngày giao tại Việt Nam.
 * @param {object} dates Ngày giao và hạn nhận giá.
 * @returns {void}
 * @throws VALIDATION_FAILED khi thời hạn không hợp lệ.
 */
function validateDates({ biddingClosesAt, neededBy }) {
  if (biddingClosesAt <= new Date() || biddingClosesAt.getTime() >= neededBy.getTime() - 7 * 3600000) {
    const message = 'Hạn chào giá phải ở tương lai và trước ngày cần hàng';
    throw new AppError('VALIDATION_FAILED', 400, message, { details: [{ field: 'biddingClosesAt', message }] });
  }
}

/**
 * Lưu nháp, chỉ thay bộ ảnh nếu có imageIds.
 * @param {number} buyerId Người tạo.
 * @param {object} input Nội dung nháp.
 * @param {string} [code] Mã nháp cần cập nhật.
 * @returns {Promise<object>} Nháp sau khi lưu.
 * @throws VALIDATION_FAILED, FORBIDDEN, NOT_FOUND, QUOTE_INVALID_STATE hoặc QUOTE_VERSION_CONFLICT.
 */
export async function save(buyerId, { imageIds, version, ...input }, code) {
  return prisma.$transaction(async tx => {
    const old = code && await lockDraft(tx, buyerId, code, version);
    validateDates({ ...old, ...input });
    if (input.categoryId && !await tx.category.count({ where: { id: input.categoryId } })) {
      throw new AppError('VALIDATION_FAILED', 400, 'Danh mục không tồn tại', {
        details: [{ field: 'categoryId', message: 'Hãy chọn danh mục hợp lệ' }],
      });
    }
    if (imageIds) {
      const count = await tx.image.count({ where: { id: { in: imageIds }, uploaderId: buyerId } });
      if (count !== imageIds.length) throw new AppError('FORBIDDEN', 403, 'Chỉ được gắn ảnh của mình');
      input.images = { ...(old && { deleteMany: {} }), create: imageIds.map(imageId => ({ imageId })) };
    }
    const row = old
      ? await tx.quoteRequest.update({ where: { id: old.id }, data: { ...input, version: { increment: 1 } } })
      : await tx.quoteRequest.create({ data: {
        ...input, buyerId, status: 'DRAFT',
        code: 'BG-' + new Date().getFullYear() + '-' + randomBytes(5).toString('hex').toUpperCase(),
        statusHistory: { create: { toStatus: 'DRAFT', actorId: buyerId } },
      } });
    return detail(tx, row.id);
  });
}

/**
 * Xóa nháp và các bản ghi phụ thuộc.
 * @param {number} buyerId Chủ nháp.
 * @param {string} code Mã yêu cầu.
 * @returns {Promise<void>}
 * @throws NOT_FOUND hoặc QUOTE_INVALID_STATE.
 */
export async function remove(buyerId, code) {
  await prisma.$transaction(async tx => {
    const { id } = await lockDraft(tx, buyerId, code);
    await tx.quoteStatusHistory.deleteMany({ where: { quoteRequestId: id } });
    await tx.quoteRequest.delete({ where: { id } });
  });
}

/**
 * Gửi yêu cầu và thông báo cho xưởng đang hoạt động trong cùng giao dịch.
 * @param {number} buyerId Chủ nháp.
 * @param {string} code Mã yêu cầu.
 * @param {number} version Phiên bản đang xem.
 * @returns {Promise<object>} Yêu cầu đã gửi.
 * @throws NOT_FOUND, QUOTE_INVALID_STATE, QUOTE_VERSION_CONFLICT hoặc VALIDATION_FAILED.
 */
export async function send(buyerId, code, version) {
  return prisma.$transaction(async tx => {
    const draft = await lockDraft(tx, buyerId, code, version);
    validateDates(draft);
    await tx.quoteRequest.update({ where: { id: draft.id }, data: {
      status: 'SENT', sentAt: new Date(), version: { increment: 1 },
      statusHistory: { create: { fromStatus: 'DRAFT', toStatus: 'SENT', actorId: buyerId } },
    } });
    const shops = await tx.workshop.findMany({
      where: { categories: { some: { categoryId: draft.categoryId } }, owner: { status: 'ACTIVE', role: 'ARTISAN' } },
      select: { ownerId: true },
    });
    await notifyMany(shops.map(s => s.ownerId), 'QUOTE_NEW', 'Yêu cầu báo giá mới ' + code, '/bao-gia/' + code, tx);
    return detail(tx, draft.id);
  });
}
