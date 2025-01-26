/*
  Warnings:

  - The primary key for the `Account` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `discountedPrice` on the `Course` table. All the data in the column will be lost.
  - You are about to drop the column `estimatedDuration` on the `Course` table. All the data in the column will be lost.
  - You are about to drop the column `instructorId` on the `Course` table. All the data in the column will be lost.
  - You are about to drop the column `previewVideoAssetId` on the `Course` table. All the data in the column will be lost.
  - You are about to drop the column `thumbnailAssetId` on the `Course` table. All the data in the column will be lost.
  - You are about to drop the column `whatYouLearn` on the `Course` table. All the data in the column will be lost.
  - The `status` column on the `Course` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `CourseReview` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `Enrollment` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `status` on the `Enrollment` table. All the data in the column will be lost.
  - The primary key for the `PasswordResetToken` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `VerificationToken` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the `Chapter` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ImageAssetDetails` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InstructorProfile` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Module` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `UserProgress` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `VideoAssetDetails` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_CourseToInstructorProfile` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[userId,courseId]` on the table `Enrollment` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[email,token]` on the table `PasswordResetToken` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[email,token]` on the table `VerificationToken` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "ContentState" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ContentType" AS ENUM ('VIDEO', 'DOCUMENT', 'QUIZ', 'ASSIGNMENT');

-- DropIndex
DROP INDEX "Account_providerAccountId_idx";

-- DropIndex
DROP INDEX "Asset_bucket_idx";

-- DropIndex
DROP INDEX "Asset_status_idx";

-- DropIndex
DROP INDEX "Asset_type_idx";

-- DropIndex
DROP INDEX "Course_createdAt_idx";

-- DropIndex
DROP INDEX "Course_instructorId_idx";

-- DropIndex
DROP INDEX "Course_instructorId_slug_key";

-- DropIndex
DROP INDEX "Course_previewVideoAssetId_idx";

-- DropIndex
DROP INDEX "Course_slug_idx";

-- DropIndex
DROP INDEX "Course_status_deletedAt_idx";

-- DropIndex
DROP INDEX "Course_thumbnailAssetId_idx";

-- DropIndex
DROP INDEX "CourseReview_userId_idx";

-- DropIndex
DROP INDEX "Enrollment_courseId_status_idx";

-- DropIndex
DROP INDEX "Enrollment_userId_status_idx";

-- DropIndex
DROP INDEX "PasswordResetToken_email_key";

-- DropIndex
DROP INDEX "User_createdAt_idx";

-- DropIndex
DROP INDEX "User_deletedAt_idx";

-- DropIndex
DROP INDEX "VerificationToken_email_key";

-- AlterTable
ALTER TABLE "Account" DROP CONSTRAINT "Account_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "provider" DROP DEFAULT,
ADD CONSTRAINT "Account_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Account_id_seq";

-- AlterTable
ALTER TABLE "Asset" ALTER COLUMN "type" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Course" DROP COLUMN "discountedPrice",
DROP COLUMN "estimatedDuration",
DROP COLUMN "instructorId",
DROP COLUMN "previewVideoAssetId",
DROP COLUMN "thumbnailAssetId",
DROP COLUMN "whatYouLearn",
ADD COLUMN     "learningGoals" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "previewVideoId" TEXT,
ADD COLUMN     "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "subtitle" VARCHAR(200),
ADD COLUMN     "thumbnailId" TEXT,
ADD COLUMN     "totalDuration" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totalLectures" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "description" DROP NOT NULL,
ALTER COLUMN "price" SET DEFAULT 0,
DROP COLUMN "status",
ADD COLUMN     "status" "ContentState" NOT NULL DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE "CourseReview" DROP CONSTRAINT "CourseReview_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "CourseReview_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "CourseReview_id_seq";

-- AlterTable
ALTER TABLE "Enrollment" DROP CONSTRAINT "Enrollment_pkey",
DROP COLUMN "status",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "Enrollment_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Enrollment_id_seq";

-- AlterTable
ALTER TABLE "PasswordResetToken" DROP CONSTRAINT "PasswordResetToken_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "PasswordResetToken_id_seq";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "headline" VARCHAR(150),
ADD COLUMN     "social" JSONB,
ADD COLUMN     "website" VARCHAR(255);

-- AlterTable
ALTER TABLE "VerificationToken" DROP CONSTRAINT "VerificationToken_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "VerificationToken_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "VerificationToken_id_seq";

-- DropTable
DROP TABLE "Chapter";

-- DropTable
DROP TABLE "ImageAssetDetails";

-- DropTable
DROP TABLE "InstructorProfile";

-- DropTable
DROP TABLE "Module";

-- DropTable
DROP TABLE "UserProgress";

-- DropTable
DROP TABLE "VideoAssetDetails";

-- DropTable
DROP TABLE "_CourseToInstructorProfile";

-- DropEnum
DROP TYPE "ChapterStatus";

-- DropEnum
DROP TYPE "CourseStatus";

-- DropEnum
DROP TYPE "EnrollmentStatus";

-- DropEnum
DROP TYPE "ModuleStatus";

-- CreateTable
CREATE TABLE "VideoAsset" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "muxAssetId" VARCHAR(255) NOT NULL,
    "muxPlaybackId" VARCHAR(255),
    "duration" INTEGER NOT NULL DEFAULT 0,
    "thumbnailUrl" TEXT,
    "aspectRatio" VARCHAR(10),

    CONSTRAINT "VideoAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseInstructor" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "bio" TEXT,
    "title" VARCHAR(100),
    "featured" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CourseInstructor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Section" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "position" VARCHAR(50) NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "Section_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Content" (
    "id" TEXT NOT NULL,
    "sectionId" TEXT NOT NULL,
    "type" "ContentType" NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "position" VARCHAR(50) NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "isPreview" BOOLEAN NOT NULL DEFAULT false,
    "isFree" BOOLEAN NOT NULL DEFAULT false,
    "videoId" TEXT,
    "attachments" JSONB,
    "duration" INTEGER,
    "content" JSONB,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "Content_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Progress" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "watchSeconds" INTEGER NOT NULL DEFAULT 0,
    "lastPosition" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "completedAt" TIMESTAMP(6),
    "lastAccessAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VideoAsset_assetId_key" ON "VideoAsset"("assetId");

-- CreateIndex
CREATE UNIQUE INDEX "VideoAsset_muxAssetId_key" ON "VideoAsset"("muxAssetId");

-- CreateIndex
CREATE INDEX "VideoAsset_muxAssetId_idx" ON "VideoAsset"("muxAssetId");

-- CreateIndex
CREATE INDEX "CourseInstructor_instructorId_idx" ON "CourseInstructor"("instructorId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseInstructor_courseId_instructorId_key" ON "CourseInstructor"("courseId", "instructorId");

-- CreateIndex
CREATE INDEX "Section_courseId_idx" ON "Section"("courseId");

-- CreateIndex
CREATE INDEX "Section_position_idx" ON "Section"("position");

-- CreateIndex
CREATE INDEX "Content_sectionId_idx" ON "Content"("sectionId");

-- CreateIndex
CREATE INDEX "Content_videoId_idx" ON "Content"("videoId");

-- CreateIndex
CREATE INDEX "Content_position_idx" ON "Content"("position");

-- CreateIndex
CREATE INDEX "Progress_contentId_idx" ON "Progress"("contentId");

-- CreateIndex
CREATE UNIQUE INDEX "Progress_enrollmentId_contentId_key" ON "Progress"("enrollmentId", "contentId");

-- CreateIndex
CREATE INDEX "Asset_type_status_idx" ON "Asset"("type", "status");

-- CreateIndex
CREATE INDEX "Asset_bucket_key_idx" ON "Asset"("bucket", "key");

-- CreateIndex
CREATE INDEX "Course_status_idx" ON "Course"("status");

-- CreateIndex
CREATE INDEX "Course_thumbnailId_idx" ON "Course"("thumbnailId");

-- CreateIndex
CREATE INDEX "Course_previewVideoId_idx" ON "Course"("previewVideoId");

-- CreateIndex
CREATE INDEX "Enrollment_courseId_idx" ON "Enrollment"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "Enrollment_userId_courseId_key" ON "Enrollment"("userId", "courseId");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_email_token_key" ON "PasswordResetToken"("email", "token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_email_token_key" ON "VerificationToken"("email", "token");
