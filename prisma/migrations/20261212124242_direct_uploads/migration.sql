-- AlterEnum
ALTER TYPE "PhotoStatus" ADD VALUE 'UPLOADING';

-- AlterTable
ALTER TABLE "Photo" ADD COLUMN     "displayKey" TEXT,
ADD COLUMN     "thumbKey" TEXT;

-- CreateIndex
CREATE INDEX "Photo_status_createdAt_idx" ON "Photo"("status", "createdAt");
