// Xóa dữ liệu ứng dụng rồi tạo bộ mẫu dùng chung trong một giao dịch.
import 'dotenv/config';
import { preparePhotos, addDemoBatches } from './demo-batches.js';
import { slugify } from '../src/utils/slugify.js';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const url = new URL(process.env.DATABASE_URL);
if (!['development', 'test'].includes(process.env.NODE_ENV || 'development') ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !/^\/vcraft(?:_test)?$/.test(url.pathname) || url.searchParams.has('host')) {
  throw new Error('Seed xóa toàn bộ dữ liệu, chỉ chạy trên vcraft hoặc vcraft_test ở máy local.');
}
const password = process.env.SEED_PASSWORD || 'VcraftDemo123';
if (password.length < 8 || Buffer.byteLength(password) > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  throw new Error('SEED_PASSWORD cần ít nhất 8 ký tự, tối đa 72 byte, có chữ và số.');
}

// Tên xưởng minh họa. Tọa độ các ngõ Phố Lụa © OpenStreetMap contributors (ODbL).
// https://www.openstreetmap.org/copyright
const locations = [
  ['Vân Thọ', 8, 20.979191, 105.773575],
  ['Mộc Miên', 14, 20.979415, 105.774053],
  ['Sen Hồng', 1, 20.979783, 105.773547],
  ['Tơ Ngà', 31, 20.980254, 105.774291],
  ['Cánh Én', 22, 20.980216, 105.775272],
  ['Lam Giang', 39, 20.981380, 105.774833],
  ['Bạch Mai', 24, 20.980409, 105.775750],
  ['Hồng Vân', 77, 20.981565, 105.776704],
  ['Nắng Thu', 75, 20.982390, 105.775592],
  ['Lụa Mây', 36, 20.980402, 105.776383],
];
const categories = [
  ['Khăn lụa', 'khan-lua', 'CHIEC'], ['Vải lụa vân', 'vai-lua-van', 'MET'],
  ['Áo dài lụa', 'ao-dai-lua', 'BO'], ['Cà vạt lụa', 'ca-vat-lua', 'CHIEC'],
];

const prisma = new PrismaClient();
try {
  const photos = await preparePhotos();
  const append = process.argv.includes('--append-batches');
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.$transaction(async tx => {
    if (append) return addDemoBatches(tx, photos);
    // Không dùng CASCADE để tránh vô tình xóa bảng ngoài dự án.
    await tx.$executeRaw`TRUNCATE TABLE users, session, workshops,
      workshop_images, workshop_categories, certificates, images, categories, products,
      product_images, batches, batch_milestones, milestone_images, quote_requests,
      quote_request_images, bids, quote_status_history, quote_request_batches, news,
      notifications RESTART IDENTITY`;
    const createUser = (email, fullName, role, mustChangePassword = false) => tx.user.create({
      data: { email, fullName, role, passwordHash, status: 'ACTIVE', mustChangePassword },
    });
    await createUser('admin.demo@vcraft.test', 'Quản trị Demo', 'ADMIN');
    await createUser('buyer.demo@vcraft.test', 'Khách mua sỉ Demo', 'BUYER');
    const ids = [];
    for (const [name, slug, defaultUnit] of categories) {
      const category = await tx.category.create({ data: { name, slug, defaultUnit, sortOrder: ids.length } });
      ids.push(category.id);
    }
    for (const [i, [name, alley, latitude, longitude]] of locations.entries()) {
      const email = i ? `artisan${i + 1}.demo@vcraft.test` : 'artisan.demo@vcraft.test';
      const owner = await createUser(email, 'Nghệ nhân ' + name, 'ARTISAN');
      const workshop = await tx.workshop.create({ data: {
        owner: { connect: { id: owner.id } }, name: 'Xưởng ' + name, slug: slugify('Xưởng ' + name),
        coverImage: { create: { ...photos[['loom', 'dye', 'artisan'][i % 3]], uploaderId: owner.id } },
        address: `Ngõ ${alley} Phố Lụa, Vạn Phúc, Hà Đông, Hà Nội`,
        latitude, longitude, isOpenForVisit: true,
        categories: { create: [i, i + 1].map(n => ({ categoryId: ids[n % ids.length] })) },
      } });
      if (i === 0) {
        await tx.batch.create({ data: {
          workshopId: workshop.id, code: 'VP-7K3Q9A', name: 'Lụa vân chữ Thọ',
          material: 'Tơ tằm', pattern: 'Chữ Thọ', lengthM: 32, status: 'IN_PROGRESS',
          startedOn: new Date('2026-10-02'),
          story: 'Xưởng chọn tơ trắng ngà, nhuộm từng con sợi trước khi mắc cửi. Hoa văn chữ Thọ hiện dần theo từng lượt thoi.',
          milestones: { create: [
            { stage: 'NHAP_TO', title: 'Chọn tơ tằm', happenedOn: new Date('2026-10-02'), sortOrder: 1 },
            { stage: 'NHUOM_SOI', title: 'Nhuộm sợi màu ngà', happenedOn: new Date('2026-10-06'), sortOrder: 2 },
            { stage: 'DET', title: 'Dệt vân chữ Thọ', happenedOn: new Date('2026-10-10'), sortOrder: 3 },
          ] },
        } });
      }
    }
    // Nghệ nhân vừa được Admin cấp tài khoản: mật khẩu demo đóng vai mật khẩu tạm ghi trên giấy,
    // đăng nhập lần đầu bị bắt đổi mật khẩu. Admin chưa nhập tọa độ và danh mục, nên xưởng nằm tạm
    // ở trung tâm làng và chưa nhận thông báo báo giá cho tới khi nghệ nhân tự chọn danh mục.
    const newcomer = await createUser('artisan.moi@vcraft.test', 'Nghệ nhân Mới Cấp', 'ARTISAN', true);
    await tx.workshop.create({ data: {
      owner: { connect: { id: newcomer.id } }, name: 'Xưởng Mới Cấp', slug: slugify('Xưởng Mới Cấp'),
      coverImage: { create: { ...photos.loom, uploaderId: newcomer.id } },
      address: 'Phố Lụa, Vạn Phúc, Hà Đông, Hà Nội', latitude: 20.9805, longitude: 105.775,
    } });
    await addDemoBatches(tx, photos);
  }, { timeout: 20000 });
  console.log(append ? 'Đã bổ sung các lô mẫu còn thiếu.' :
    'Đã tạo 13 tài khoản (1 nghệ nhân phải đổi mật khẩu), 11 xưởng, 4 danh mục, 11 lô và 24 sản phẩm.');
} finally {
  await prisma.$disconnect();
}
