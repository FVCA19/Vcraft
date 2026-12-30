// Vòng đời yêu cầu báo giá và quyền xem theo vai trò.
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
  return { ...row, quantity: Number(row.quantity), neededBy: neededBy.toISOString().slice(0, 10), bidCount: _count.bids };
}

/**
 * Khách chỉ thấy đơn của mình. Admin được tra cứu các đơn đã rời nháp.
 * @param {object} user Người xem.
 * @param {object} query Bộ lọc.
 * @returns {Promise<object>} Danh sách và phân trang.
 */
export async function list(user, { status, page, limit, q }) {
  const where = user.role !== 'ADMIN' ? { buyerId: user.id, status } : {
    AND: [{ status: { not: 'DRAFT' } }, { status }],
    ...(q && { OR: ['title', 'code'].map(key => ({ [key]: { contains: q, mode: 'insensitive' } })) }),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.quoteRequest.findMany({ where, select: summaryFields, orderBy: { id: 'desc' },
      take: limit, skip: (page - 1) * limit }),
    prisma.quoteRequest.count({ where }),
  ]);
  return { data: rows.map(row => {
    const item = summary(row);
    if (user.role === 'ADMIN') delete item.bidCount;
    return item;
  }), meta: { page, limit, total } };
}

const bidFields = {
  id: true, unitPrice: true, totalPrice: true, deliveryDate: true, note: true, status: true, updatedAt: true,
  workshop: { select: { id: true, name: true, slug: true } },
};

function bidDto(bid) {
  return bid && { ...bid, unitPrice: Number(bid.unitPrice), totalPrice: Number(bid.totalPrice),
    deliveryDate: bid.deliveryDate.toISOString().slice(0, 10) };
}

function notFound() {
  throw new AppError('NOT_FOUND', 404, 'Không tìm thấy yêu cầu hoặc dữ liệu liên quan');
}

const openStates = ['SENT', 'BIDDING'];

/** Chỉ đọc giá của chính xưởng khi người xem là nghệ nhân. */
async function detail(tx, id, user) {
  const artisan = user.role === 'ARTISAN';
  const row = await tx.quoteRequest.findUnique({
    where: { id }, select: {
      ...summaryFields, buyerId: true, description: true, budgetMax: true, deliveryAddress: true,
      acceptedBidId: true, buyer: { select: { fullName: true, phone: true, email: true } },
      images: { include: { image: true }, orderBy: { imageId: 'asc' } },
      bids: { where: artisan ? { workshopId: user.workshopId } : {}, select: bidFields, orderBy: { id: 'asc' } },
      batches: { select: { batch: { select: { id: true, name: true, code: true, status: true } } } },
      statusHistory: !artisan && { orderBy: { id: 'asc' }, select: {
        fromStatus: true, toStatus: true, note: true, createdAt: true, actor: { select: { fullName: true } },
      } },
    },
  });
  if (!row) notFound();
  const { buyerId, buyer, deliveryAddress, images, bids, batches, acceptedBidId, statusHistory, ...fields } = row;
  const owner = user.role === 'BUYER' && buyerId === user.id;
  if (!owner && (row.status === 'DRAFT' || user.role === 'BUYER')) notFound();
  const result = { ...summary(fields), budgetMax: fields.budgetMax === null ? null : Number(fields.budgetMax), images: images.map(link => toImageDto(link.image)) };
  if (artisan) {
    if (!bids.length && !openStates.includes(row.status)) notFound();
    delete result.bidCount;
    result.myBid = bidDto(bids[0] ?? null);
    if (bids[0]?.id !== acceptedBidId) {
      return { ...result, viewerRole: 'ARTISAN', buyer: { fullName: buyer.fullName } };
    }
    result.viewerRole = 'WINNER';
  } else {
    result.viewerRole = owner ? 'OWNER' : 'ADMIN';
    result.acceptedBidId = acceptedBidId;
    result.bids = bids.map(bidDto);
    result.history = statusHistory.map(({ actor, ...entry }) => ({ ...entry, actorName: actor?.fullName ?? null }));
  }
  return { ...result, buyer, deliveryAddress, batches: batches.map(link => link.batch) };
}

export function show(user, code) {
  return prisma.$transaction(async tx => {
    const row = await tx.quoteRequest.findUnique({ where: { code }, select: { id: true } });
    if (!row) notFound();
    return detail(tx, row.id, user);
  }, { isolationLevel: 'RepeatableRead' });
}

/** Phân trang theo hai nhóm để ưu tiên danh mục xưởng ngay cả khi trang cắt ngang hai nhóm. */
export function artisanList(workshopId, { page, limit, category, bidStatus }, open) {
  return prisma.$transaction(async tx => {
    const ids = (await tx.workshopCategory.findMany({ where: { workshopId } })).map(c => c.categoryId);
    const where = open
      ? { status: { in: openStates }, biddingClosesAt: { gt: new Date() }, category: { slug: category } }
      : { bids: { some: { workshopId, status: bidStatus } } };
    const total = await tx.quoteRequest.count({ where });
    const matching = open ? await tx.quoteRequest.count({ where: { ...where, categoryId: { in: ids } } }) : 0;
    const skip = (page - 1) * limit;
    const fetchRows = (categoryId, offset, take) => tx.quoteRequest.findMany({
      where: { ...where, categoryId }, skip: offset, take, orderBy: { id: 'desc' },
      select: { ...summaryFields, _count: false, bids: { where: { workshopId }, select: bidFields } },
    });
    const rows = skip < matching ? await fetchRows({ in: ids }, skip, limit) : [];
    if (rows.length < limit) {
      rows.push(...await fetchRows(open ? { notIn: ids } : undefined, Math.max(0, skip - matching), limit - rows.length));
    }
    const data = rows.map(({ bids, neededBy, ...fields }) => ({
      ...fields, quantity: Number(fields.quantity), neededBy: neededBy.toISOString().slice(0, 10), matchesMyCategories: ids.includes(fields.category.id),
      myBid: bidDto(bids[0] ?? null),
    }));
    return { data, meta: { page, limit, total } };
  }, { isolationLevel: 'RepeatableRead' });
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
  const draft = await lockQuote(tx, { id: buyerId, role: 'BUYER' }, code, version);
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
    return detail(tx, row.id, { id: buyerId, role: 'BUYER' });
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
    return detail(tx, draft.id, { id: buyerId, role: 'BUYER' });
  });
}

function invalidState() {
  throw new AppError('QUOTE_INVALID_STATE', 409, 'Thao tác không phù hợp với trạng thái hiện tại');
}

/** Mọi thao tác ghi đều khóa yêu cầu trước khi đọc giá, kiểm tra phiên bản và đổi trạng thái. */
async function lockQuote(tx, user, code, version) {
  const [row] = await tx.$queryRaw`SELECT id FROM quote_requests WHERE code = ${code} FOR UPDATE`;
  if (!row) notFound();
  const quote = await tx.quoteRequest.findUniqueOrThrow({
    where: { id: row.id }, include: { acceptedBid: { select: { workshopId: true, workshop: { select: { ownerId: true } } } } },
  });
  if (user.role === 'BUYER' ? quote.buyerId !== user.id : quote.status === 'DRAFT') notFound();
  if (version !== undefined && quote.version !== version) {
    throw new AppError('QUOTE_VERSION_CONFLICT', 409, 'Yêu cầu đã thay đổi', {
      current: { version: quote.version, status: quote.status },
    });
  }
  return quote;
}

async function advance(tx, quote, actorId, status, data = {}, note) {
  await tx.quoteRequest.update({ where: { id: quote.id }, data: {
    ...data, status, version: { increment: 1 },
    ...(status !== quote.status && { statusHistory: { create: {
      actorId, fromStatus: quote.status, toStatus: status, note,
    } } }),
  } });
}

/** Rút và chào lại dùng cùng bản ghi, không tạo giá thứ hai cho một xưởng. */
export function changeBid(user, code, input) {
  return prisma.$transaction(async tx => {
    const quote = await lockQuote(tx, user, code);
    if (!openStates.includes(quote.status) || quote.biddingClosesAt <= new Date()) {
      throw new AppError('BIDDING_CLOSED', 409, 'Yêu cầu đã đóng nhận giá');
    }
    const key = { quoteRequestId: quote.id, workshopId: user.workshopId };
    if (!input) {
      const result = await tx.bid.updateMany({ where: { ...key, status: 'SUBMITTED' }, data: { status: 'WITHDRAWN' } });
      if (!result.count) notFound();
      await advance(tx, quote, user.id, 'BIDDING');
      return;
    }
    const totalPrice = quote.quantity.mul(input.unitPrice).toDecimalPlaces(0);
    if (totalPrice.gt(Number.MAX_SAFE_INTEGER)) {
      throw new AppError('VALIDATION_FAILED', 400, 'Tổng giá vượt giới hạn số nguyên chính xác');
    }
    const data = { ...input, note: input.note ?? null, status: 'SUBMITTED', totalPrice };
    const bid = await tx.bid.upsert({
      where: { quoteRequestId_workshopId: key }, create: { ...key, ...data }, update: data, select: bidFields,
    });
    await advance(tx, quote, user.id, 'BIDDING');
    await notifyMany([quote.buyerId], 'BID_RECEIVED', 'Có giá chào cho ' + code, '/bao-gia/' + code, tx);
    return bidDto(bid);
  });
}

async function acceptBid(tx, quote, user, bidId) {
  if (quote.status !== 'BIDDING') invalidState();
  const where = { quoteRequestId: quote.id, status: 'SUBMITTED' };
  const bids = await tx.bid.findMany({ where, select: { id: true, workshop: { select: { ownerId: true } } } });
  const winner = bids.find(b => b.id === bidId);
  if (!winner) invalidState();
  await tx.bid.update({ where: { id: bidId }, data: { status: 'ACCEPTED' } });
  await tx.bid.updateMany({ where, data: { status: 'REJECTED' } });
  await advance(tx, quote, user.id, 'ACCEPTED', { acceptedBidId: bidId, acceptedAt: new Date() });
  const link = '/bao-gia/' + quote.code;
  const others = bids.filter(b => b.id !== bidId).map(b => b.workshop.ownerId);
  await notifyMany([winner.workshop.ownerId], 'BID_ACCEPTED', 'Giá chào được chọn cho ' + quote.code, link, tx);
  await notifyMany(others, 'BID_REJECTED', 'Giá chào không được chọn cho ' + quote.code, link, tx);
}

/** Khách đổi trạng thái đơn và gửi thông báo trong cùng giao dịch. */
export function buyerAction(user, code, action, { version, bidId, reason }) {
  return prisma.$transaction(async tx => {
    const quote = await lockQuote(tx, user, code, version);
    const link = '/bao-gia/' + code;
    if (action === 'accept') {
      await acceptBid(tx, quote, user, bidId);
    } else if (action === 'cancel') {
      if (!['DRAFT', ...openStates].includes(quote.status)) invalidState();
      const bids = await tx.bid.findMany({
        where: { quoteRequestId: quote.id, status: 'SUBMITTED' }, select: { workshop: { select: { ownerId: true } } },
      });
      await advance(tx, quote, user.id, 'CANCELLED', {}, reason);
      await notifyMany(bids.map(b => b.workshop.ownerId), 'QUOTE_CANCELLED', 'Khách đã hủy ' + code, link, tx);
    } else if (action === 'confirm-delivery') {
      if (quote.status !== 'IN_PRODUCTION') invalidState();
      await advance(tx, quote, user.id, 'DELIVERED', { deliveredAt: new Date() });
      await notifyMany([quote.acceptedBid.workshop.ownerId], 'QUOTE_DELIVERED', 'Khách đã nhận hàng ' + code, link, tx);
    } else invalidState();
    return detail(tx, quote.id, user);
  });
}

/** Chỉ xưởng thắng được sản xuất và liên kết lô của chính mình. */
export function production(user, code, { version, batchId, batchCode }) {
  return prisma.$transaction(async tx => {
    const quote = await lockQuote(tx, user, code, version);
    if (!quote.acceptedBid) invalidState();
    if (quote.acceptedBid.workshopId !== user.workshopId) {
      throw new AppError('FORBIDDEN', 403, 'Chỉ xưởng được chọn mới có quyền thao tác');
    }
    if (version !== undefined) {
      if (quote.status !== 'ACCEPTED') invalidState();
      await advance(tx, quote, user.id, 'IN_PRODUCTION');
    } else {
      if (quote.status !== 'IN_PRODUCTION') invalidState();
      const batch = await tx.batch.findFirst({
        where: { workshopId: user.workshopId, id: batchId, code: batchCode }, select: { id: true },
      });
      if (!batch) notFound();
      const data = { quoteRequestId: quote.id, batchId: batch.id };
      if (batchCode) {
        if (!(await tx.quoteRequestBatch.deleteMany({ where: data })).count) notFound();
      } else {
        const added = await tx.quoteRequestBatch.createMany({ data: [data], skipDuplicates: true });
        if (!added.count) invalidState();
      }
      await advance(tx, quote, user.id, quote.status);
      if (batchCode) return;
    }
    return detail(tx, quote.id, user);
  });
}
