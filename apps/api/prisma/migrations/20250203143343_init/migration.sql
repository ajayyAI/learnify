/*
  Warnings:

  - Changed the type of `position` on the `Section` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "Section" DROP COLUMN "position",
ADD COLUMN     "position" BIGINT NOT NULL;

-- CreateIndex
CREATE INDEX "Section_position_idx" ON "Section"("position");
