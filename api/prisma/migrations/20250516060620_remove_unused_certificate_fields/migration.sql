/*
  Warnings:

  - The values [QUIZ,ASSIGNMENT] on the enum `ContentType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `certificateUrl` on the `certificate` table. All the data in the column will be lost.
  - You are about to drop the column `expiresAt` on the `certificate` table. All the data in the column will be lost.
  - You are about to drop the column `metadata` on the `certificate` table. All the data in the column will be lost.
  - You are about to drop the column `assignmentId` on the `lesson` table. All the data in the column will be lost.
  - You are about to drop the column `quizId` on the `lesson` table. All the data in the column will be lost.
  - You are about to drop the `assignment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `assignment_submission` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `course_instructor` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `discussion` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `discussion_reply` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `quiz` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `quiz_attempt` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `quiz_question` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `quiz_question_response` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[publicViewId]` on the table `certificate` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `completionDate` to the `certificate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `courseTitle` to the `certificate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `issuerName` to the `certificate` table without a default value. This is not possible if the table is not empty.
  - The required column `publicViewId` was added to the `certificate` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `recipientName` to the `certificate` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "InstructorStatus" AS ENUM ('INVITED', 'ACCEPTED', 'DECLINED', 'REMOVED');

-- CreateEnum
CREATE TYPE "InstructorRole" AS ENUM ('LEAD', 'CO_INSTRUCTOR', 'TEACHING_ASSISTANT');

-- CreateEnum
CREATE TYPE "WebhookProcessingStatus" AS ENUM ('PENDING', 'PROCESSED', 'FAILED');

-- CreateEnum
CREATE TYPE "CertificateStatus" AS ENUM ('ISSUED', 'REVOKED');

-- AlterEnum
BEGIN;
CREATE TYPE "ContentType_new" AS ENUM ('VIDEO', 'DOCUMENT');
ALTER TABLE "lesson" ALTER COLUMN "contentType" TYPE "ContentType_new" USING ("contentType"::text::"ContentType_new");
ALTER TYPE "ContentType" RENAME TO "ContentType_old";
ALTER TYPE "ContentType_new" RENAME TO "ContentType";
DROP TYPE "ContentType_old";
COMMIT;

-- DropIndex
DROP INDEX "certificate_serialNumber_idx";

-- DropIndex
DROP INDEX "lesson_assignmentId_idx";

-- DropIndex
DROP INDEX "lesson_quizId_idx";

-- AlterTable
ALTER TABLE "certificate" DROP COLUMN "certificateUrl",
DROP COLUMN "expiresAt",
DROP COLUMN "metadata",
ADD COLUMN     "completionDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "courseTitle" VARCHAR(255) NOT NULL,
ADD COLUMN     "issuerName" VARCHAR(255) NOT NULL,
ADD COLUMN     "pdfStorageKey" TEXT,
ADD COLUMN     "publicViewId" TEXT NOT NULL,
ADD COLUMN     "recipientName" VARCHAR(255) NOT NULL,
ADD COLUMN     "revocationReason" TEXT,
ADD COLUMN     "status" "CertificateStatus" NOT NULL DEFAULT 'ISSUED';

-- AlterTable
ALTER TABLE "enrollment" ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "lesson" DROP COLUMN "assignmentId",
DROP COLUMN "quizId";

-- DropTable
DROP TABLE "assignment";

-- DropTable
DROP TABLE "assignment_submission";

-- DropTable
DROP TABLE "course_instructor";

-- DropTable
DROP TABLE "discussion";

-- DropTable
DROP TABLE "discussion_reply";

-- DropTable
DROP TABLE "quiz";

-- DropTable
DROP TABLE "quiz_attempt";

-- DropTable
DROP TABLE "quiz_question";

-- DropTable
DROP TABLE "quiz_question_response";

-- DropEnum
DROP TYPE "QuestionType";

-- CreateTable
CREATE TABLE "CourseInstructor" (
    "courseId" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "role" "InstructorRole" NOT NULL DEFAULT 'CO_INSTRUCTOR',
    "status" "InstructorStatus" NOT NULL DEFAULT 'INVITED',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "canEdit" BOOLEAN NOT NULL DEFAULT false,
    "canManageQA" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "invitedById" TEXT NOT NULL,
    "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),

    CONSTRAINT "CourseInstructor_pkey" PRIMARY KEY ("courseId","instructorId")
);

-- CreateTable
CREATE TABLE "webhook_event" (
    "id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "status" "WebhookProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "lastAttemptAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CourseInstructor_instructorId_idx" ON "CourseInstructor"("instructorId");

-- CreateIndex
CREATE INDEX "CourseInstructor_status_idx" ON "CourseInstructor"("status");

-- CreateIndex
CREATE INDEX "CourseInstructor_invitedById_idx" ON "CourseInstructor"("invitedById");

-- CreateIndex
CREATE INDEX "webhook_event_event_idx" ON "webhook_event"("event");

-- CreateIndex
CREATE INDEX "webhook_event_status_idx" ON "webhook_event"("status");

-- CreateIndex
CREATE UNIQUE INDEX "certificate_publicViewId_key" ON "certificate"("publicViewId");

-- CreateIndex
CREATE INDEX "certificate_userId_courseId_idx" ON "certificate"("userId", "courseId");

-- CreateIndex
CREATE INDEX "certificate_status_idx" ON "certificate"("status");
