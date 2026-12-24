// Sinh slug cho URL đẹp từ tên tiếng Việt (tiêu chí 8), ví dụ "Xưởng lụa Vạn Phúc" → "xuong-lua-van-phuc".
// Dùng cho xưởng, sản phẩm, tin tức.

/**
 * Đổi chuỗi tiếng Việt thành slug: bỏ dấu, chữ thường, các ký tự khác chữ/số thành dấu "-".
 * @param {string} text Tên gốc.
 * @param {number} [maxLength=150] Độ dài tối đa (cột slug là VARCHAR, chừa chỗ cho hậu tố "-2", "-3"…).
 * @returns {string} Slug, có thể rỗng nếu tên không có chữ hay số nào.
 */
export function slugify(text, maxLength = 150) {
  return text
    .normalize('NFD') // tách chữ và dấu: "ạ" → "a" + dấu nặng
    .replace(/[̀-ͯ]/g, '') // bỏ các dấu vừa tách
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D') // "đ" là chữ riêng, không tách dấu được
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, maxLength)
    .replace(/^-+|-+$/g, '');
}

/**
 * Sinh slug chưa ai dùng: thử slug gốc, trùng thì thêm "-2", "-3"…
 * Hai request cùng lúc vẫn có thể ra cùng slug; ràng buộc UNIQUE của CSDL chặn lần ghi thứ hai.
 * @param {string} text Tên gốc.
 * @param {(slug: string) => Promise<boolean>} exists Hàm kiểm tra slug đã có trong bảng chưa.
 * @param {string} fallback Slug dùng khi tên không có chữ hay số nào, ví dụ "xuong".
 * @returns {Promise<string>} Slug chưa bị dùng.
 */
export async function uniqueSlug(text, exists, fallback) {
  const base = slugify(text) || fallback;
  let candidate = base;
  for (let n = 2; await exists(candidate); n++) {
    candidate = `${base}-${n}`;
  }
  return candidate;
}
