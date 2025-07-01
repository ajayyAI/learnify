/*
  Warnings:

  - Added the required column `updatedAt` to the `CourseInstructor` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CourseInstructor" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "asset" ALTER COLUMN "fileSizeBytes" SET DATA TYPE BIGINT;

-- CreateIndex
CREATE INDEX "course_categoryId_status_idx" ON "course"("categoryId", "status");

-- CreateIndex
CREATE INDEX "enrollment_userId_status_idx" ON "enrollment"("userId", "status");

-- CreateIndex
CREATE INDEX "lesson_chapterId_displayOrder_idx" ON "lesson"("chapterId", "displayOrder");

-- CreateIndex
CREATE INDEX "notification_userId_isRead_idx" ON "notification"("userId", "isRead");
