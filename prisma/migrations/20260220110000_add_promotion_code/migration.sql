-- AlterTable
ALTER TABLE "Promotion" ADD COLUMN "code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Promotion_code_key" ON "Promotion"("code");
