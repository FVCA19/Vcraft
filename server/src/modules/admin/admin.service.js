// Nghiệp vụ của Admin (trừ báo giá): cấp tài khoản nghệ nhân, quản lý người dùng, số liệu tổng quan.
import { Prisma, Role, QuoteStatus } from '@prisma/client';
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { uniqueSlug } from '../../utils/slugify.js';
import { generateTemporaryPassword } from '../../utils/password.js';
import { destroyUserSessions } from '../../utils/session.js';
import { getUserProfile, hashPassword, toUserDto, userProfileSelect } from '../auth/auth.service.js';

// Trung tâm làng lụa Vạn Phúc. Admin không nhập tọa độ thì đặt xưởng tạm ở đây (cột NOT NULL),
// nghệ nhân tự chỉnh lại trên bản đồ sau khi đăng nhập
const VILLAGE_CENTER = { lat: 20.9805, lng: 105.775 };

/**
 * Cấp tài khoản nghệ nhân (Đề 3: Admin kiểm duyệt và cấp tài khoản, tránh hàng nhái trà trộn).
 * Admin đã kiểm tra giấy tờ ngoài đời; hàm này tạo user ARTISAN và xưởng của họ trong một transaction,
 * để không bao giờ có nghệ nhân thiếu xưởng hay xưởng thiếu chủ.
 * Mật khẩu tạm do máy chủ sinh, chỉ trả về một lần; CSDL chỉ lưu bản băm.
 * @param {{ email: string, fullName: string, phone?: string, workshopName: string, address: string,
 *   categoryIds?: number[], lat?: number, lng?: number }} input
 * @returns {Promise<{ user: object, workshop: object, temporaryPassword: string }>}
 * @throws {AppError} VALIDATION_FAILED (400) khi có danh mục không tồn tại;
 *   EMAIL_TAKEN (409) khi email đã được dùng.
 */
export async function createArtisan(input) {
  const categoryIds = input.categoryIds ?? [];
  if (categoryIds.length > 0) {
    const found = await prisma.category.count({ where: { id: { in: categoryIds } } });
    if (found !== categoryIds.length) {
      throw new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', {
        details: [{ field: 'categoryIds', message: 'Có danh mục không tồn tại' }],
      });
    }
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  let created;
  try {
    created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          phone: input.phone,
          role: 'ARTISAN',
          status: 'ACTIVE',
          // Mật khẩu tạm đã qua tay Admin (ghi trên giấy) nên bắt đổi ở lần đăng nhập đầu
          mustChangePassword: true,
        },
        select: { id: true },
      });

      // slug sinh một lần lúc cấp tài khoản, không đổi khi sửa tên, để link cũ không hỏng
      const slug = await uniqueSlug(
        input.workshopName,
        async (s) => (await tx.workshop.count({ where: { slug: s } })) > 0,
        'xuong',
      );
      const workshop = await tx.workshop.create({
        data: {
          ownerId: user.id,
          slug,
          name: input.workshopName,
          address: input.address,
          phone: input.phone,
          latitude: input.lat ?? VILLAGE_CENTER.lat,
          longitude: input.lng ?? VILLAGE_CENTER.lng,
          categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
        },
        select: { id: true, slug: true, name: true },
      });
      return { userId: user.id, workshop };
    });
  } catch (err) {
    // Dựa vào ràng buộc UNIQUE của CSDL (như khi đăng ký) để hai lần cấp cùng email thì chỉ một lần thành công
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002' &&
      String(err.meta?.target).includes('email')
    ) {
      throw new AppError('EMAIL_TAKEN', 409, 'Email này đã được dùng');
    }
    throw err;
  }

  return {
    user: await getUserProfile(created.userId),
    workshop: { ...created.workshop, thumbUrl: null },
    temporaryPassword,
  };
}

// ===================== Admin quản lý người dùng =====================

const ADMIN_USER_SELECT = { ...userProfileSelect, createdAt: true, lastLoginAt: true };

/**
 * Đổi bản ghi người dùng sang dạng AdminUser (User + createdAt, lastLoginAt).
 * @param {object} row Bản ghi chọn bằng ADMIN_USER_SELECT.
 * @returns {object} AdminUser.
 */
function toAdminUserDto(row) {
  return { ...toUserDto(row), createdAt: row.createdAt, lastLoginAt: row.lastLoginAt };
}

/**
 * Danh sách người dùng cho trang quản lý, mới tạo trước.
 * @param {{ role?: string, status?: string, q?: string, page: number, limit: number }} query
 * @returns {Promise<{ items: object[], total: number }>} Các AdminUser của trang hiện tại và tổng số.
 */
export async function listUsers({ role, status, q, page, limit }) {
  const where = {
    ...(role && { role }),
    ...(status && { status }),
    // Tìm theo email, họ tên hoặc số điện thoại, không phân biệt hoa thường
    ...(q && {
      OR: ['email', 'fullName', 'phone'].map((field) => ({ [field]: { contains: q, mode: 'insensitive' } })),
    }),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: ADMIN_USER_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);
  return { items: rows.map(toAdminUserDto), total };
}

/**
 * Khóa hoặc mở khóa tài khoản. Khóa thì xóa mọi phiên của người đó để họ bị đăng xuất ngay trên mọi thiết bị.
 * @param {number} adminId Admin đang đăng nhập.
 * @param {number} userId Tài khoản cần đổi.
 * @param {'ACTIVE'|'LOCKED'} status
 * @returns {Promise<object>} AdminUser sau khi đổi.
 * @throws {AppError} CANNOT_LOCK_SELF (409) khi Admin tự khóa mình; NOT_FOUND (404) khi không có tài khoản.
 */
export async function updateUserStatus(adminId, userId, status) {
  // Tự khóa mình thì không ai mở lại được nếu đây là Admin duy nhất
  if (status === 'LOCKED' && userId === adminId) {
    throw new AppError('CANNOT_LOCK_SELF', 409, 'Bạn không thể tự khóa tài khoản của mình');
  }
  const exists = await prisma.user.count({ where: { id: userId } });
  if (!exists) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy tài khoản');

  const row = await prisma.user.update({ where: { id: userId }, data: { status }, select: ADMIN_USER_SELECT });
  // requireAuth cũng chặn tài khoản LOCKED ở mỗi request; xóa phiên thêm để không còn phiên nào sót trong CSDL
  if (status === 'LOCKED') await destroyUserSessions(userId);
  return toAdminUserDto(row);
}

/**
 * Cấp lại mật khẩu tạm khi người dùng quên (web không có email khôi phục). Bật cờ bắt đổi mật khẩu
 * và xóa mọi phiên, để ai đang giữ phiên cũ (có thể là người lạ) bị đăng xuất.
 * @param {number} userId
 * @returns {Promise<{ temporaryPassword: string }>} Mật khẩu tạm, chỉ trả một lần.
 * @throws {AppError} NOT_FOUND (404) khi không có tài khoản hoặc tài khoản là Admin
 *   (Admin tự đổi bằng POST /api/me/password; không để Admin này chiếm tài khoản Admin khác).
 */
export async function resetUserPassword(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || user.role === 'ADMIN') throw new AppError('NOT_FOUND', 404, 'Không tìm thấy tài khoản');

  const temporaryPassword = generateTemporaryPassword();
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true },
  });
  await destroyUserSessions(userId);
  return { temporaryPassword };
}

// ===================== Số liệu tổng quan =====================

/**
 * Đổi kết quả groupBy thành object { giá trị: số lượng }, có đủ mọi giá trị của enum (chưa có thì 0),
 * để trang tổng quan luôn hiện đủ ô, không phải kiểm tra thiếu khóa.
 * @param {string[]} keys Mọi giá trị của enum.
 * @param {Array<{ _count: { _all: number } }>} groups Kết quả prisma.groupBy.
 * @param {string} field Tên cột đã group.
 * @returns {Record<string, number>}
 */
function countByKey(keys, groups, field) {
  const result = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const g of groups) result[g[field]] = g._count._all;
  return result;
}

/**
 * Số liệu cho trang tổng quan của Admin: số xưởng, số sản phẩm, tài khoản theo vai trò, yêu cầu báo giá theo trạng thái.
 * Đếm mọi trạng thái (kể cả nháp, đã ẩn, đã khóa) vì đây là số liệu quản lý, không phải trang công khai.
 * @returns {Promise<{ workshops: number, products: number, usersByRole: Record<string, number>,
 *   quotesByStatus: Record<string, number> }>}
 */
export async function getStats() {
  // Một transaction để các con số cùng chụp tại một thời điểm
  const [workshops, products, users, quotes] = await prisma.$transaction([
    prisma.workshop.count(),
    prisma.product.count(),
    prisma.user.groupBy({ by: ['role'], _count: { _all: true }, orderBy: { role: 'asc' } }),
    prisma.quoteRequest.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
  ]);
  return {
    workshops,
    products,
    usersByRole: countByKey(Object.values(Role), users, 'role'),
    quotesByStatus: countByKey(Object.values(QuoteStatus), quotes, 'status'),
  };
}
