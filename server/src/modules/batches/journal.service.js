// Khóa lô trước khi đổi nhật ký để tránh ghi thêm mốc sau khi đã chốt.
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { detail, include } from './batches.service.js';

/**
 * Lấy dữ liệu điền sẵn, bỏ ảnh và ngày của lô gốc.
 * @param {number} workshopId Xưởng đang đăng nhập.
 * @param {string} code Mã lô.
 * @returns {Promise<object>} Thông tin và các bước mẫu.
 * @throws NOT_FOUND nếu lô không thuộc xưởng.
 */
export async function template(workshopId, code) {
  const row = await prisma.batch.findUnique({
    where: { code, workshopId },
    select: { name: true, material: true, pattern: true, story: true,
      milestones: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], select: { stage: true, title: true } } },
  });
  if (!row) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy lô');
  const { milestones, ...fields } = row;
  return { ...fields, stages: milestones };
}

/**
 * Trả lỗi theo trường để giao diện đặt thông báo đúng ô.
 * @param {string} field Tên trường.
 * @param {string} message Lý do.
 * @returns {never}
 * @throws VALIDATION_FAILED.
 */
function invalid(field, message) {
  throw new AppError('VALIDATION_FAILED', 400, message, { details: [{ field, message }] });
}

/**
 * Kiểm tra ngày theo lịch Việt Nam, không phụ thuộc múi giờ máy chủ.
 * @param {Date} value Ngày nhập.
 * @param {Date} start Ngày bắt đầu.
 * @param {string} field Tên trường.
 * @returns {void}
 * @throws VALIDATION_FAILED nếu ngày nằm ngoài khoảng.
 */
function checkDay(value, start, field) {
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  if (value < start || value.toISOString().slice(0, 10) > today) {
    invalid(field, 'Ngày phải từ lúc bắt đầu lô đến hôm nay');
  }
}

/**
 * Cập nhật nhật ký và hoàn thành lô dưới cùng khóa hàng PostgreSQL.
 * @param {object} user Nghệ nhân sở hữu lô.
 * @param {object} params Mã lô và ID mốc nếu có.
 * @param {string} action Thao tác do route quyết định.
 * @param {object} body Dữ liệu đã kiểm tra.
 * @returns {Promise<object|undefined>} Lô, mốc hoặc không có nội dung khi xóa.
 * @throws NOT_FOUND, BATCH_LOCKED, BATCH_INCOMPLETE, VALIDATION_FAILED hoặc FORBIDDEN.
 */
export async function mutate(user, { code, id }, action, body) {
  return prisma.$transaction(async tx => {
    const [locked] = await tx.$queryRaw`SELECT id FROM batches
      WHERE code = ${code} AND workshop_id = ${user.workshopId} FOR UPDATE`;
    if (!locked) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy lô');
    const where = { id: locked.id };
    const batch = await tx.batch.findUniqueOrThrow({ where, include: {
      milestones: { orderBy: { sortOrder: 'asc' }, select: {
        id: true, sortOrder: true, happenedOn: true, _count: { select: { images: true } },
      } },
    } });
    if (batch.status !== 'IN_PROGRESS') throw new AppError('BATCH_LOCKED', 409, 'Lô đã hoàn thành');
    const steps = batch.milestones;
    const ids = new Set(steps.map(m => m.id));
    if (id && !ids.has(id)) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy mốc trong lô');
    if (action === 'complete') {
      if (!steps.some(m => m._count.images)) {
        throw new AppError('BATCH_INCOMPLETE', 409, 'Cần ít nhất một mốc có ảnh');
      }
      checkDay(body.completedOn, batch.startedOn, 'completedOn');
      if (steps.some(m => m.happenedOn > body.completedOn)) invalid('completedOn', 'Ngày hoàn thành phải sau hoặc cùng ngày với mốc cuối');
      return detail(await tx.batch.update({ where, data: { status: 'COMPLETED', completedOn: body.completedOn }, include }));
    }
    if (action === 'order') {
      if (body.ids.length !== ids.size || body.ids.some(key => !ids.has(key))) {
        invalid('ids', 'Cần gửi đầy đủ các mốc của lô, mỗi mốc đúng một lần');
      }
      for (const [index, key] of body.ids.entries()) {
        await tx.batchMilestone.update({ where: { id: key }, data: { sortOrder: index + 1 } });
      }
      return detail(await tx.batch.findUniqueOrThrow({ where, include }));
    }
    if (action === 'delete') {
      await tx.batchMilestone.delete({ where: { id } });
      return;
    }
    const { imageIds, ...data } = body;
    if (data.happenedOn) checkDay(data.happenedOn, batch.startedOn, 'happenedOn');
    if (imageIds) {
      const count = await tx.image.count({ where: { uploaderId: user.id, id: { in: imageIds } } });
      if (count !== imageIds.length) throw new AppError('FORBIDDEN', 403, 'Chỉ được gắn ảnh của mình');
      data.images = {
        ...(id && { deleteMany: {} }),
        create: imageIds.map((imageId, sortOrder) => ({ imageId, sortOrder })),
      };
    }
    const saved = id
      ? await tx.batchMilestone.update({ where: { id }, data })
      : await tx.batchMilestone.create({ data: {
        ...data, batchId: batch.id, sortOrder: (steps.at(-1)?.sortOrder ?? 0) + 1,
      } });
    const result = detail(await tx.batch.findUniqueOrThrow({ where, include }));
    return result.milestones.find(m => m.id === saved.id);
  });
}
