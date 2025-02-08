/*
  Warnings:

  - The primary key for the `CourseInstructor` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `bio` on the `CourseInstructor` table. All the data in the column will be lost.
  - You are about to drop the column `id` on the `CourseInstructor` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `CourseInstructor` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "CourseInstructor_courseId_instructorId_key";

-- AlterTable
ALTER TABLE "CourseInstructor" DROP CONSTRAINT "CourseInstructor_pkey",
DROP COLUMN "bio",
DROP COLUMN "id",
DROP COLUMN "title",
ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0,
ADD CONSTRAINT "CourseInstructor_pkey" PRIMARY KEY ("courseId", "instructorId");

-- CreateIndex
CREATE INDEX "CourseInstructor_courseId_order_idx" ON "CourseInstructor"("courseId", "order");
