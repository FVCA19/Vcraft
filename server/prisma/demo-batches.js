// Tạo các biến thể ảnh từ tài nguyên của dự án, dùng đường dẫn ổn định khi seed lại.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  ['VP-VAN01', 'xuong-demo-vcraft', 'Lụa vân ngà', 'ivory', 'Vân mây', 32, 450000],
  ['VP-CHAM02', 'xuong-demo-2', 'Gấm hoa chàm', 'indigo', 'Hoa sen', 60, 520000],
  ['VP-MAY03', 'xuong-demo-5', 'Khăn lụa mây trắng', 'ivory', 'Mây cuộn', 24, 380000],
];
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
  for (const [index, [code, slug, name, color, pattern, lengthM, price]] of demo.entries()) {
    if (await tx.batch.findUnique({ where: { code } })) continue;
    const shop = await tx.workshop.findUniqueOrThrow({ where: { slug } });
    const category = await tx.category.findUniqueOrThrow({ where: {
      slug: index === 2 ? 'khan-lua' : 'vai-lua-van',
    } });
    const imageIds = {};
    for (const [key, fields] of Object.entries(photos)) {
      const image = await tx.image.create({ data: { ...fields, uploaderId: shop.ownerId } });
      imageIds[key] = image.id;
    }
    const coverImageId = imageIds[color];
    const day = n => new Date(Date.UTC(2026, 8 + index, 1 + n * 3));
    const material = 'Tơ tằm';
    const batch = await tx.batch.create({ data: {
      workshopId: shop.id, name, code, material, pattern, lengthM, coverImageId,
      story: `${shop.name} dệt ${lengthM} mét lụa từ tơ tằm. Họa tiết ${pattern.toLowerCase()} được tạo ngay trên khung cửi, hiện rõ khi nghiêng tấm lụa dưới ánh sáng.`,
      startedOn: day(0), completedOn: day(6), status: 'COMPLETED',
      milestones: { create: steps.map(([stage, title, description, key], n) => ({
        stage, title, description, happenedOn: day(n), sortOrder: n + 1,
        images: { create: { imageId: imageIds[key ?? color] } },
      })) },
    } });
    await tx.product.create({ data: {
      workshopId: shop.id, batchId: batch.id, categoryId: category.id, slug: code.toLowerCase(),
      name, material, pattern, price, unit: category.defaultUnit, stockQty: index === 2 ? 12 : lengthM,
      coverImageId, status: 'PUBLISHED', images: { create: { imageId: coverImageId } },
    } });
  }
}
