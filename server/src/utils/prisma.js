// Một PrismaClient dùng chung cho cả ứng dụng; mỗi client giữ một nhóm kết nối CSDL riêng,
// nên tạo nhiều client sẽ nhanh hết kết nối.
import { PrismaClient, Prisma } from '@prisma/client';

// Cột DECIMAL (tiền, số lượng, tọa độ) mặc định ra chuỗi trong JSON ("450000").
// Hợp đồng API yêu cầu số (450000), nên đổi một lần ở đây cho mọi response.
Prisma.Decimal.prototype.toJSON = function toJSON() {
  return this.toNumber();
};

export const prisma = new PrismaClient();
