-- CreateEnum
CREATE TYPE "MappingCategory" AS ENUM ('RATE', 'VAS');

-- CreateTable
CREATE TABLE "user_rate_mapping" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "deliveryPartnerId" INTEGER NOT NULL,
    "modeId" INTEGER NOT NULL,
    "category" "MappingCategory" NOT NULL,
    "referenceId" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_rate_mapping_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_rate_mapping_userId_idx" ON "user_rate_mapping"("userId");

-- CreateIndex
CREATE INDEX "user_rate_mapping_modeId_idx" ON "user_rate_mapping"("modeId");

-- CreateIndex
CREATE INDEX "user_rate_mapping_referenceId_idx" ON "user_rate_mapping"("referenceId");

-- CreateIndex
CREATE INDEX "user_rate_mapping_category_idx" ON "user_rate_mapping"("category");

-- AddForeignKey
ALTER TABLE "user_rate_mapping" ADD CONSTRAINT "user_rate_mapping_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_rate_mapping" ADD CONSTRAINT "user_rate_mapping_deliveryPartnerId_fkey" FOREIGN KEY ("deliveryPartnerId") REFERENCES "delivery_partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_rate_mapping" ADD CONSTRAINT "user_rate_mapping_modeId_fkey" FOREIGN KEY ("modeId") REFERENCES "modes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
