-- AlterTable
ALTER TABLE "rate_chart" ADD COLUMN     "deliveryPartnerId" INTEGER;

-- AlterTable
ALTER TABLE "rate_chart_item" ADD COLUMN     "deliveryPartnerId" INTEGER;

-- AlterTable
ALTER TABLE "vas_master" ADD COLUMN     "deliveryPartnerId" INTEGER;

-- AlterTable
ALTER TABLE "vas_rate" ADD COLUMN     "deliveryPartnerId" INTEGER;

-- AddForeignKey
ALTER TABLE "rate_chart" ADD CONSTRAINT "rate_chart_deliveryPartnerId_fkey" FOREIGN KEY ("deliveryPartnerId") REFERENCES "delivery_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rate_chart_item" ADD CONSTRAINT "rate_chart_item_deliveryPartnerId_fkey" FOREIGN KEY ("deliveryPartnerId") REFERENCES "delivery_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vas_master" ADD CONSTRAINT "vas_master_deliveryPartnerId_fkey" FOREIGN KEY ("deliveryPartnerId") REFERENCES "delivery_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vas_rate" ADD CONSTRAINT "vas_rate_deliveryPartnerId_fkey" FOREIGN KEY ("deliveryPartnerId") REFERENCES "delivery_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
