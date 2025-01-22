-- AlterEnum
ALTER TYPE "ContentState" ADD VALUE 'UNPUBLISHED';

-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "discountPrice" DECIMAL(10,2);
