// Lỗi nghiệp vụ có mã: service ném AppError, error handler chung chuyển thành JSON { error: ... }.

export class AppError extends Error {
  /**
   * Tạo lỗi nghiệp vụ.
   * @param {string} code Mã lỗi trong docs/api-contract.md, ví dụ 'NOT_FOUND', 'EMAIL_TAKEN'.
   * @param {number} httpStatus Mã HTTP trả về, ví dụ 404, 409.
   * @param {string} message Câu thông báo tiếng Việt cho người dùng.
   * @param {object} [extra] Trường thêm vào body lỗi: `details` (lỗi validate)
   *   hoặc `current` (QUOTE_VERSION_CONFLICT).
   */
  constructor(code, httpStatus, message, extra = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.extra = extra;
  }
}
