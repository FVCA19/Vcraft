// Nghiệp vụ tài khoản của chính mình: sửa thông tin cá nhân, đổi mật khẩu.
import bcrypt from 'bcrypt';
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { destroyUserSessions } from '../../utils/session.js';
import { getUserProfile, hashPassword } from '../auth/auth.service.js';

/**
 * Sửa họ tên, số điện thoại, ảnh đại diện của người đang đăng nhập.
 * @param {number} userId Người đang đăng nhập.
 * @param {{ fullName?: string, phone?: string, avatarImageId?: number|null }} input
 * @returns {Promise<object>} User sau khi sửa.
 * @throws {AppError} VALIDATION_FAILED (400) khi avatarImageId không phải ảnh do chính người này tải lên.
 */
export async function updateMe(userId, input) {
  if (input.avatarImageId) {
    // Chỉ gắn được ảnh do chính mình tải lên (docs/schema.md, quy tắc quyền sở hữu)
    const image = await prisma.image.findFirst({
      where: { id: input.avatarImageId, uploaderId: userId },
      select: { id: true },
    });
    if (!image) {
      throw new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', {
        details: [{ field: 'avatarImageId', message: 'Ảnh không tồn tại' }],
      });
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      fullName: input.fullName,
      phone: input.phone,
      avatarImageId: input.avatarImageId,
    },
  });
  return getUserProfile(userId);
}

/**
 * Đổi mật khẩu rồi đăng xuất mọi thiết bị khác, phòng khi mật khẩu cũ đã bị lộ.
 * Phiên đang dùng được giữ lại để người dùng không bị đăng xuất.
 * @param {number} userId Người đang đăng nhập.
 * @param {{ currentPassword: string, newPassword: string }} input
 * @param {string} currentSid Mã phiên hiện tại (không xóa).
 * @returns {Promise<void>}
 * @throws {AppError} VALIDATION_FAILED (400) khi mật khẩu hiện tại không đúng.
 */
export async function changePassword(userId, { currentPassword, newPassword }, currentSid) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError('VALIDATION_FAILED', 400, 'Dữ liệu không hợp lệ', {
      details: [{ field: 'currentPassword', message: 'Mật khẩu hiện tại không đúng' }],
    });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  await destroyUserSessions(userId, currentSid);
}
