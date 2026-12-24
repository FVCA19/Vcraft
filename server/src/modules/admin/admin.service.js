// Nghiệp vụ của Admin (trừ báo giá): cấp tài khoản nghệ nhân.
import { Prisma } from '@prisma/client';
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { uniqueSlug } from '../../utils/slugify.js';
import { generateTemporaryPassword } from '../../utils/password.js';
import { getUserProfile, hashPassword } from '../auth/auth.service.js';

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
