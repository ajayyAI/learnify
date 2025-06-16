-- AlterTable
ALTER TABLE "feedback" ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "sentiment" VARCHAR(10),
ALTER COLUMN "name" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "feedback_sentiment_idx" ON "feedback"("sentiment");
