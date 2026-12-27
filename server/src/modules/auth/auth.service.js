// Nghiệp vụ tài khoản: đăng ký, đăng nhập, và dựng dữ liệu người dùng trả về cho frontend.
import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';

// Số vòng băm của bcrypt: 10 vòng mất khoảng 50–100 ms, đủ chậm để dò mật khẩu tốn công
const BCRYPT_ROUNDS = 10;

// Băm sẵn một mật khẩu giả: email không tồn tại vẫn chạy bcrypt.compare cho tốn thời gian như thường,
// để kẻ gian không đo thời gian phản hồi mà biết email nào đã đăng ký
const DUMMY_HASH = bcrypt.hashSync('khong-phai-mat-khau-that', BCRYPT_ROUNDS);

// Các trường cần để dựng User trả về; không bao giờ lấy passwordHash ra ngoài. Module admin dùng lại
export const userProfileSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  status: true,
  mustChangePassword: true,
  avatarImage: { select: { thumbPath: true } },
  workshop: {
    select: { id: true, slug: true, name: true, coverImage: { select: { thumbPath: true } } },
  },
};

/**
 * Đổi bản ghi Prisma sang dạng User của hợp đồng API.
 * @param {object} user Kết quả truy vấn với `userProfileSelect`.
 * @returns {object} User: id, email, fullName, phone, role, status, mustChangePassword, avatarUrl, workshop.
 */
export function toUserDto(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    status: user.status,
    // true thì giao diện chuyển thẳng tới trang đổi mật khẩu; máy chủ cũng chặn ở requireAuth
    mustChangePassword: user.mustChangePassword,
    avatarUrl: user.avatarImage?.thumbPath ?? null,
    // Chỉ nghệ nhân mới có xưởng
    workshop: user.workshop
      ? {
          id: user.workshop.id,
          slug: user.workshop.slug,
          name: user.workshop.name,
          thumbUrl: user.workshop.coverImage?.thumbPath ?? null,
        }
      : null,
  };
}

/**
 * Lấy hồ sơ người dùng theo id, dạng trả về cho frontend.
 * @param {number} userId
 * @returns {Promise<object>} User theo hợp đồng API.
 * @throws {AppError} UNAUTHENTICATED (401) khi người dùng không còn tồn tại.
 */
export async function getUserProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userProfileSelect });
  if (!user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Bạn cần đăng nhập');
  }
  return toUserDto(user);
}

/**
 * Băm mật khẩu bằng bcrypt (có salt ngẫu nhiên, nên hai người cùng mật khẩu vẫn ra hai chuỗi khác nhau).
 * @param {string} password Mật khẩu gốc.
 * @returns {Promise<string>} Chuỗi băm để lưu vào users.password_hash.
 */
export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Đăng ký tài khoản khách (BUYER), hoạt động ngay. Nghệ nhân không tự đăng ký: Admin kiểm tra giấy tờ
 * ngoài đời rồi cấp tài khoản (admin.service.js), để tránh hàng nhái trà trộn (Đề 3).
 * @param {{ email: string, password: string, fullName: string, phone?: string }} input
 * @returns {Promise<object>} User vừa tạo.
 * @throws {AppError} EMAIL_TAKEN (409) khi email đã được dùng.
 */
export async function register(input) {
  const passwordHash = await hashPassword(input.password);
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        role: 'BUYER',
        status: 'ACTIVE',
        lastLoginAt: new Date(),
      },
      select: userProfileSelect,
    });
    return toUserDto(user);
  } catch (err) {
    // Dựa vào ràng buộc UNIQUE của CSDL thay vì kiểm tra trước, để hai người đăng ký cùng lúc
    // một email thì vẫn chỉ một người thành công
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('EMAIL_TAKEN', 409, 'Email này đã được dùng');
    }
    throw err;
  }
}

/**
 * Đăng nhập bằng email và mật khẩu.
 * Sai email hay sai mật khẩu đều trả cùng một lỗi để không lộ email nào đã đăng ký.
 * Tài khoản còn mật khẩu tạm vẫn đăng nhập được (để đổi mật khẩu); User trả về có `mustChangePassword: true`.
 * @param {{ email: string, password: string }} input
 * @returns {Promise<object>} User đã đăng nhập.
 * @throws {AppError} INVALID_CREDENTIALS (401) khi sai email hoặc mật khẩu;
 *   ACCOUNT_LOCKED (403) khi tài khoản bị Admin khóa.
 */
export async function login({ email, password }) {
  const found = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, status: true },
  });

  const passwordOk = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);
  if (!found || !passwordOk) {
    throw new AppError('INVALID_CREDENTIALS', 401, 'Email hoặc mật khẩu không đúng');
  }
  // Kiểm tra khóa sau khi đúng mật khẩu, để người không biết mật khẩu không dò được tài khoản nào bị khóa
  if (found.status === 'LOCKED') {
    throw new AppError('ACCOUNT_LOCKED', 403, 'Tài khoản đã bị khóa, vui lòng liên hệ Ban quản lý');
  }

  const user = await prisma.user.update({
    where: { id: found.id },
    data: { lastLoginAt: new Date() },
    select: userProfileSelect,
  });
  return toUserDto(user);
}
