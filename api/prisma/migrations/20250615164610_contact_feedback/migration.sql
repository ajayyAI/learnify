/*
  Warnings:

  - You are about to drop the column `timeSpentSeconds` on the `lesson_progress` table. All the data in the column will be lost.
  - You are about to drop the column `watchedSeconds` on the `lesson_progress` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "lesson_progress" DROP COLUMN "timeSpentSeconds",
DROP COLUMN "watchedSeconds",
ADD COLUMN     "scrollPercent" INTEGER;

-- CreateTable
CREATE TABLE "contact_message" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contact_message_email_idx" ON "contact_message"("email");

-- CreateIndex
CREATE INDEX "contact_message_isRead_idx" ON "contact_message"("isRead");

-- CreateIndex
CREATE INDEX "feedback_email_idx" ON "feedback"("email");

-- CreateIndex
CREATE INDEX "feedback_isRead_idx" ON "feedback"("isRead");
