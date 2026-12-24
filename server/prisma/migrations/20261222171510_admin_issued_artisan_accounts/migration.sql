-- Nghệ nhân không tự đăng ký nữa: Admin cấp tài khoản và bắt đổi mật khẩu ở lần đăng nhập đầu.
-- Bỏ bảng hồ sơ artisan_applications, bỏ trạng thái PENDING/REJECTED, thêm cột must_change_password.

-- Dọn dữ liệu cũ trước khi đổi enum, nếu không câu đổi kiểu sẽ lỗi trên CSDL đã có dữ liệu thử.
-- Tài khoản nghệ nhân tự đăng ký (chờ duyệt hoặc bị từ chối) không còn hợp lệ: khóa lại.
UPDATE "users" SET "status" = 'LOCKED' WHERE "status" IN ('PENDING', 'REJECTED');
-- Thông báo duyệt/từ chối hồ sơ không còn ý nghĩa.
DELETE FROM "notifications" WHERE "type" IN ('ACCOUNT_APPROVED', 'ACCOUNT_REJECTED');

-- AlterEnum
BEGIN;
CREATE TYPE "NotificationType_new" AS ENUM ('QUOTE_NEW', 'BID_RECEIVED', 'BID_ACCEPTED', 'BID_REJECTED', 'QUOTE_CANCELLED', 'QUOTE_DELIVERED');
ALTER TABLE "notifications" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "NotificationType_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "UserStatus_new" AS ENUM ('ACTIVE', 'LOCKED');
ALTER TABLE "users" ALTER COLUMN "status" TYPE "UserStatus_new" USING ("status"::text::"UserStatus_new");
ALTER TYPE "UserStatus" RENAME TO "UserStatus_old";
ALTER TYPE "UserStatus_new" RENAME TO "UserStatus";
DROP TYPE "UserStatus_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "artisan_applications" DROP CONSTRAINT "artisan_applications_evidence_image_id_fkey";

-- DropForeignKey
ALTER TABLE "artisan_applications" DROP CONSTRAINT "artisan_applications_reviewed_by_fkey";

-- DropForeignKey
ALTER TABLE "artisan_applications" DROP CONSTRAINT "artisan_applications_user_id_fkey";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "must_change_password" BOOLEAN NOT NULL DEFAULT false;

-- DropTable
DROP TABLE "artisan_applications";

-- DropEnum
DROP TYPE "ApplicationStatus";

