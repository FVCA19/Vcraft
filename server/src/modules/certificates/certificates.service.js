// Nghiệp vụ giấy chứng nhận của xưởng (nghệ nhân làng nghề, OCOP…): thêm, sửa, xóa.
// Chứng nhận hiện trên hồ sơ công khai, giúp khách tin xưởng thật, không phải hàng nhái (Đề 3).
import { prisma } from '../../utils/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { assertOwnImages, toImageDto } from '../images/images.service.js';

const CERTIFICATE_SELECT = { id: true, name: true, issuer: true, issuedDate: true, image: true };

/**
 * Đổi bản ghi chứng nhận sang dạng Certificate của hợp đồng API. Module xưởng dùng lại.
 * @param {{ id: number, name: string, issuer: string|null, issuedDate: Date|null, image: object|null }} row
 * @returns {object} Certificate.
 */
export function toCertificateDto({ issuedDate, image, ...rest }) {
  return {
    ...rest,
    // Cột DATE: chỉ trả YYYY-MM-DD theo quy ước, không kèm giờ
    issuedDate: issuedDate ? issuedDate.toISOString().slice(0, 10) : null,
    image: image ? toImageDto(image) : null,
  };
}

/**
 * Tìm chứng nhận thuộc xưởng của mình.
 * @param {number} workshopId
 * @param {number} id
 * @returns {Promise<void>}
 * @throws {AppError} NOT_FOUND (404) khi không có hoặc là của xưởng khác (không trả 403 để không lộ dữ liệu).
 */
async function assertOwnCertificate(workshopId, id) {
  const found = await prisma.certificate.count({ where: { id, workshopId } });
  if (!found) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy chứng nhận');
}

/**
 * Thêm chứng nhận cho xưởng của nghệ nhân đang đăng nhập.
 * @param {{ id: number, workshopId: number }} user `req.user` sau requireActiveArtisan.
 * @param {{ name: string, issuer?: string|null, issuedDate?: Date|null, imageId?: number|null }} input
 * @returns {Promise<object>} Certificate vừa tạo.
 * @throws {AppError} VALIDATION_FAILED (400) khi ảnh không phải do mình tải lên.
 */
export async function createCertificate(user, input) {
  if (input.imageId) await assertOwnImages(prisma, user.id, [input.imageId], 'imageId');
  const row = await prisma.certificate.create({
    data: { ...input, workshopId: user.workshopId },
    select: CERTIFICATE_SELECT,
  });
  return toCertificateDto(row);
}

/**
 * Sửa chứng nhận của xưởng mình; gửi trường nào thì đổi trường đó.
 * @param {{ id: number, workshopId: number }} user
 * @param {number} id
 * @param {object} input Các trường cần đổi.
 * @returns {Promise<object>} Certificate sau khi sửa.
 * @throws {AppError} NOT_FOUND (404) khi không phải chứng nhận của xưởng mình;
 *   VALIDATION_FAILED (400) khi ảnh không phải do mình tải lên.
 */
export async function updateCertificate(user, id, input) {
  await assertOwnCertificate(user.workshopId, id);
  if (input.imageId) await assertOwnImages(prisma, user.id, [input.imageId], 'imageId');
  const row = await prisma.certificate.update({ where: { id }, data: input, select: CERTIFICATE_SELECT });
  return toCertificateDto(row);
}

/**
 * Xóa chứng nhận của xưởng mình. Ảnh chụp giấy vẫn còn trong bảng `images`, nghệ nhân tự xóa nếu muốn.
 * @param {{ workshopId: number }} user
 * @param {number} id
 * @returns {Promise<void>}
 * @throws {AppError} NOT_FOUND (404) khi không phải chứng nhận của xưởng mình.
 */
export async function deleteCertificate(user, id) {
  // deleteMany kèm workshopId: kiểm tra quyền và xóa trong một câu lệnh
  const { count } = await prisma.certificate.deleteMany({ where: { id, workshopId: user.workshopId } });
  if (!count) throw new AppError('NOT_FOUND', 404, 'Không tìm thấy chứng nhận');
}
