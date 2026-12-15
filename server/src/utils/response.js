// Hàm trả response thành công theo đúng dạng của hợp đồng API: { data } hoặc { data, meta }.

/**
 * Trả dữ liệu thành công.
 * @param {import('express').Response} res
 * @param {*} data Dữ liệu đặt trong trường `data`.
 * @param {number} [status=200] Mã HTTP.
 * @returns {import('express').Response}
 */
export function ok(res, data, status = 200) {
  return res.status(status).json({ data });
}

/**
 * Trả 201 khi vừa tạo bản ghi mới.
 * @param {import('express').Response} res
 * @param {*} data Bản ghi vừa tạo.
 * @returns {import('express').Response}
 */
export function created(res, data) {
  return ok(res, data, 201);
}

/**
 * Trả 204, không có body (ví dụ đăng xuất, xóa).
 * @param {import('express').Response} res
 * @returns {import('express').Response}
 */
export function noContent(res) {
  return res.status(204).end();
}

/**
 * Trả danh sách có phân trang.
 * @param {import('express').Response} res
 * @param {Array} data Các phần tử của trang hiện tại.
 * @param {{ page: number, limit: number, total: number }} meta Thông tin phân trang.
 * @returns {import('express').Response}
 */
export function paginated(res, data, { page, limit, total }) {
  return res.status(200).json({ data, meta: { page, limit, total } });
}
