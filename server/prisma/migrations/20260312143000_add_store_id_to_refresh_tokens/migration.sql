-- AlterTable
ALTER TABLE "refresh_tokens"
ADD COLUMN "store_id" TEXT;

-- AddForeignKey
ALTER TABLE "refresh_tokens"
ADD CONSTRAINT "refresh_tokens_store_id_fkey"
FOREIGN KEY ("store_id")
REFERENCES "stores"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "refresh_tokens_store_id_idx" ON "refresh_tokens"("store_id");
