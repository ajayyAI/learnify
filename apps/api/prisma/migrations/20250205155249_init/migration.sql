/*
  Warnings:

  - Changed the type of `position` on the `Content` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "Content" DROP COLUMN "position",
ADD COLUMN     "position" BIGINT NOT NULL;

-- CreateIndex
CREATE INDEX "Content_position_idx" ON "Content"("position");
