// Tài khoản dùng riêng để kiểm tra giao diện trong môi trường phát triển.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(serverRoot, '.env'), quiet: true });

if (process.env.NODE_ENV === 'production') {
  throw new Error('Không chạy seed tài khoản demo trong môi trường production.');
}

const password = process.env.SEED_PASSWORD || 'VcraftDemo123';
if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  throw new Error('SEED_PASSWORD cần 8–72 ký tự, có chữ và số.');
}

const prisma = new PrismaClient();
const accounts = [
  { email: 'buyer.demo@vcraft.test', fullName: 'Khách mua sỉ Demo', role: 'BUYER' },
  { email: 'artisan.demo@vcraft.test', fullName: 'Nghệ nhân Demo', role: 'ARTISAN' },
  { email: 'admin.demo@vcraft.test', fullName: 'Quản trị Demo', role: 'ADMIN' },
];

try {
  const passwordHash = await bcrypt.hash(password, 10);
  for (const account of accounts) {
    const user = await prisma.user.upsert({
      where: { email: account.email },
      create: { ...account, passwordHash, status: 'ACTIVE' },
      update: { fullName: account.fullName, role: account.role, passwordHash, status: 'ACTIVE' },
    });
    if (account.role === 'ARTISAN') {
      await prisma.workshop.upsert({
        where: { slug: 'xuong-demo-vcraft' },
        create: {
          ownerId: user.id,
          slug: 'xuong-demo-vcraft',
          name: 'Xưởng Nghệ nhân Demo',
          address: 'Làng lụa Vạn Phúc, Hà Đông, Hà Nội',
          latitude: 20.9781,
          longitude: 105.7752,
          isOpenForVisit: true,
        },
        update: { ownerId: user.id },
      });
    }
  }
  console.log('Đã tạo/cập nhật 3 tài khoản demo.');
  for (const account of accounts) console.log(`${account.role}: ${account.email}`);
  console.log(`Mật khẩu: ${password}`);
} finally {
  await prisma.$disconnect();
}
