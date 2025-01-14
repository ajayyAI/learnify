/*
  Warnings:

  - You are about to drop the column `durationSeconds` on the `Chapter` table. All the data in the column will be lost.
  - You are about to drop the `Session` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "AssetStatus" AS ENUM ('PENDING', 'PROCESSING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('IMAGE', 'VIDEO', 'DOCUMENT', 'AUDIO', 'OTHER');

-- AlterTable
ALTER TABLE "Asset" ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "status" "AssetStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "type" "AssetType" NOT NULL DEFAULT 'OTHER';

-- AlterTable
ALTER TABLE "Chapter" DROP COLUMN "durationSeconds";

-- DropTable
DROP TABLE "Session";

-- CreateTable
CREATE TABLE "VideoAssetDetails" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "muxAssetId" VARCHAR(255) NOT NULL,
    "muxPlaybackId" VARCHAR(255),
    "duration" INTEGER NOT NULL DEFAULT 0,
    "quality" VARCHAR(50),
    "resolution" VARCHAR(50),

    CONSTRAINT "VideoAssetDetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImageAssetDetails" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "format" VARCHAR(50),

    CONSTRAINT "ImageAssetDetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstructorProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" VARCHAR(100) NOT NULL,
    "headline" VARCHAR(100) NOT NULL,
    "biography" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "yearsOfExperience" INTEGER NOT NULL DEFAULT 0,
    "qualification" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,
    "deletedAt" TIMESTAMP(6),

    CONSTRAINT "InstructorProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CourseToInstructorProfile" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CourseToInstructorProfile_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "VideoAssetDetails_assetId_key" ON "VideoAssetDetails"("assetId");

-- CreateIndex
CREATE UNIQUE INDEX "VideoAssetDetails_muxAssetId_key" ON "VideoAssetDetails"("muxAssetId");

-- CreateIndex
CREATE INDEX "VideoAssetDetails_muxAssetId_idx" ON "VideoAssetDetails"("muxAssetId");

-- CreateIndex
CREATE UNIQUE INDEX "ImageAssetDetails_assetId_key" ON "ImageAssetDetails"("assetId");

-- CreateIndex
CREATE UNIQUE INDEX "InstructorProfile_userId_key" ON "InstructorProfile"("userId");

-- CreateIndex
CREATE INDEX "InstructorProfile_userId_idx" ON "InstructorProfile"("userId");

-- CreateIndex
CREATE INDEX "InstructorProfile_createdAt_idx" ON "InstructorProfile"("createdAt");

-- CreateIndex
CREATE INDEX "InstructorProfile_deletedAt_idx" ON "InstructorProfile"("deletedAt");

-- CreateIndex
CREATE INDEX "InstructorProfile_yearsOfExperience_idx" ON "InstructorProfile"("yearsOfExperience");

-- CreateIndex
CREATE INDEX "InstructorProfile_userId_deletedAt_idx" ON "InstructorProfile"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "_CourseToInstructorProfile_B_index" ON "_CourseToInstructorProfile"("B");

-- CreateIndex
CREATE INDEX "Asset_type_idx" ON "Asset"("type");

-- CreateIndex
CREATE INDEX "Asset_status_idx" ON "Asset"("status");
