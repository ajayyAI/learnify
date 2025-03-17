/*
  Warnings:

  - You are about to drop the column `previewVideoId` on the `course` table. All the data in the column will be lost.
  - Made the column `title` on table `lesson_resource` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('INTERNAL', 'EXTERNAL');

-- DropIndex
DROP INDEX "course_previewVideoId_idx";

-- DropIndex
DROP INDEX "lesson_resource_lessonId_assetId_key";

-- AlterTable
ALTER TABLE "course" DROP COLUMN "previewVideoId",
ADD COLUMN     "promoVideoId" TEXT;

-- AlterTable
ALTER TABLE "lesson_resource" ADD COLUMN     "externalUrl" TEXT,
ADD COLUMN     "resourceType" "ResourceType" NOT NULL DEFAULT 'INTERNAL',
ALTER COLUMN "assetId" DROP NOT NULL,
ALTER COLUMN "title" SET NOT NULL;

-- CreateIndex
CREATE INDEX "course_promoVideoId_idx" ON "course"("promoVideoId");
