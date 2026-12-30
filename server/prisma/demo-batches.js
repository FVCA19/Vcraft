// Tạo các biến thể ảnh từ tài nguyên của dự án, dùng đường dẫn ổn định khi seed lại.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify } from '../src/utils/slugify.js';
import sharp from 'sharp';

const server = fileURLToPath(new URL('../', import.meta.url));
const assets = {
  ivory: 'silk_van_ivory_1797652231146.jpg',
  indigo: 'silk_indigo_brocade_1797652231505.jpg',
  loom: 'hero_van_phuc_loom_1797652230682.jpg',
  dye: 'workshop_dyeing_courtyard_1797652232460.jpg',
  artisan: 'workshop_artisan_portrait_1797652231701.jpg',
};
const demo = [
  ['VP-VAN01', 'xuong-van-tho', 'Lụa vân ngà', 'ivory', 'Vân mây', 32, 450000],
  ['VP-CHAM02', 'xuong-moc-mien', 'Gấm hoa chàm', 'indigo', 'Hoa sen', 60, 520000],
  ['VP-MAY03', 'xuong-canh-en', 'Khăn lụa mây trắng', 'ivory', 'Mây cuộn', 24, 380000],
];
// Xưởng, danh mục, tên dòng sản phẩm, ảnh, hoa văn, chiều dài, giá, màu và chất liệu.
const collections = [
  ['Sen Hồng', 'ao-dai-lua', 'Áo dài', 'ivory', 'Cánh đào', 42, 1850000, 'Hồng phấn', 'Lụa satin'],
  ['Tơ Ngà', 'ca-vat-lua', 'Cà vạt', 'indigo', 'Sóng nước', 18, 220000, 'Xanh biển', 'Gấm tơ tằm'],
  ['Lam Giang', 'vai-lua-van', 'Lụa vân', 'indigo', 'Trúc xanh', 55, 630000, 'Xanh rêu', 'Lụa đũi'],
  ['Bạch Mai', 'ao-dai-lua', 'Áo dài', 'ivory', 'Mai trắng', 48, 2150000, 'Trắng sữa', 'Lụa organza'],
  ['Hồng Vân', 'khan-lua', 'Khăn lụa', 'ivory', 'Cúc họa mi', 30, 310000, 'Vàng nhạt', 'Lụa chiffon'],
  ['Nắng Thu', 'khan-lua', 'Khăn choàng', 'indigo', 'Lá phong', 35, 710000, 'Tím than', 'Lụa satin'],
  ['Lụa Mây', 'vai-lua-van', 'Vải lụa', 'ivory', 'Chim hạc', 50, 810000, 'Kem', 'Lụa đũi'],
];
const privateVariants = { 'VP-LUA04': 'HIDDEN', 'VP-LUA05': 'DRAFT', 'VP-LUA06': 'HIDDEN', 'VP-LUA07': 'DRAFT' };
const steps = [
  ['NHAP_TO', 'Tuyển tơ', 'Chọn con tơ đều sợi, loại các đoạn tơ rối.', 'artisan'],
  ['XU_LY_TO', 'Chuội tơ', 'Gỡ keo tơ rồi hong khô trước khi lên màu.', 'ivory'],
  ['NHUOM_SOI', 'Nhuộm sợi', 'Thử màu trên một bó nhỏ rồi nhuộm theo mẻ.', 'dye'],
  ['MAC_CUI', 'Mắc cửi', 'Căng đều sợi dọc theo khổ vải.', 'loom'],
  ['DET', 'Dệt hoa văn', 'Kiểm tra độ khít và nhịp lặp của hoa văn.', 'loom'],
  ['HOAN_THIEN', 'Hoàn thiện', 'Soát mép vải, kiểm tra lỗi dưới ánh sáng tự nhiên.', 'artisan'],
  ['THANH_PHAM', 'Thành phẩm', 'Đo lại chiều dài, cuộn và gắn mã truy xuất.'],
];

export async function preparePhotos() {
  const photos = {};
  for (const [key, file] of Object.entries(assets)) {
    const buffer = await fs.readFile(path.join(server, '../client/src/assets/images', file));
    const { width, height, format } = await sharp(buffer).metadata();
    const originalPath = '/uploads/original/demo/' + file;
    await fs.mkdir(path.join(server, 'uploads/original/demo'), { recursive: true });
    await fs.mkdir(path.join(server, 'uploads/demo'), { recursive: true });
    await fs.writeFile(path.join(server, originalPath), buffer);
    const fields = { originalPath, width, height, mimeType: 'image/' + format, sizeBytes: buffer.length };
    for (const [label, size] of Object.entries({ thumb: 400, medium: 960, large: 1600 })) {
      const url = `/uploads/demo/${key}-${label}.webp`;
      await sharp(buffer).rotate().resize({ width: size, withoutEnlargement: true })
        .webp({ quality: 88 }).toFile(path.join(server, url));
      fields[label + 'Path'] = url;
    }
    photos[key] = fields;
  }
  return photos;
}

export async function addDemoBatches(tx, photos) {
  const rows = demo.map(([code, slug, name, photo, pattern, length, price], i) =>
    [code, slug, name, photo, pattern, length, price, ['Trắng ngà', 'Chàm', 'Trắng'][i],
      'Tơ tằm', i === 2 ? 'khan-lua' : 'vai-lua-van']);
  for (const [i, [shop, category, line, photo, pattern, length, price, color, material]] of collections.entries()) {
    rows.push(['VP-LUA0' + (i + 1), slugify('Xưởng ' + shop), line + ' ' + pattern,
      photo, pattern, length, price, color, material, category]);
  }
  for (const [index, row] of rows.entries()) {
    const [code, slug, name, photo, pattern, lengthM, price, color, material, categorySlug] = row;
    if (await tx.batch.findUnique({ where: { code } })) continue;
    const shop = await tx.workshop.findUniqueOrThrow({ where: { slug } });
    const category = await tx.category.findUniqueOrThrow({ where: { slug: categorySlug } });
    const imageIds = {};
    for (const [key, fields] of Object.entries(photos)) {
      const image = await tx.image.create({ data: { ...fields, uploaderId: shop.ownerId } });
      imageIds[key] = image.id;
    }
    const coverImageId = imageIds[photo];
    const day = n => new Date(Date.UTC(2026, 8 + index % 3, 1 + n * 3));
    const batch = await tx.batch.create({ data: {
      workshopId: shop.id, name, code, material, pattern, lengthM, coverImageId,
      story: `${shop.name} dệt ${lengthM} mét lụa màu ${color.toLowerCase()}. Họa tiết ${pattern.toLowerCase()} được tạo ngay trên khung cửi, hiện rõ khi nghiêng tấm lụa dưới ánh sáng.`,
      startedOn: day(0), completedOn: day(6), status: 'COMPLETED',
      milestones: { create: steps.map(([stage, title, description, key], n) => ({
        stage, title, description, happenedOn: day(n), sortOrder: n + 1,
        images: { create: { imageId: imageIds[key ?? photo] } },
      })) },
    } });
    const variants = index < demo.length ? [''] : [' tiêu chuẩn', ' cao cấp', ' giới hạn'];
    for (const [i, suffix] of variants.entries()) {
      const status = i === 2 ? (privateVariants[code] ?? 'PUBLISHED') : 'PUBLISHED';
      await tx.product.create({ data: {
        workshopId: shop.id, batchId: batch.id, categoryId: category.id,
        slug: suffix ? slugify(name + suffix) : code.toLowerCase(),
        name: name + suffix, material, pattern, color, price: price + i * 25000,
        unit: category.defaultUnit, stockQty: suffix ? 3 + i : index === 2 ? 12 : lengthM,
        coverImageId, status, images: { create: { imageId: coverImageId } },
      } });
    }
  }
}
