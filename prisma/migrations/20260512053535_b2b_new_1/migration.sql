-- DropIndex
DROP INDEX "Mode_deliveryPartnerId_code_key";

-- CreateTable
CREATE TABLE "rate_chart" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT,
    "modeId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_chart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_chart_item" (
    "id" SERIAL NOT NULL,
    "rateChartId" INTEGER NOT NULL,
    "modeId" INTEGER NOT NULL,
    "fromZone" TEXT NOT NULL,
    "toZone" TEXT NOT NULL,
    "rate" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_chart_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vas_master" (
    "id" SERIAL NOT NULL,
    "modeId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vas_master_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vas_rate" (
    "id" SERIAL NOT NULL,
    "rateChartId" INTEGER NOT NULL,
    "vasMasterId" INTEGER NOT NULL,
    "modeId" INTEGER NOT NULL,
    "value" DECIMAL(10,2),
    "minCharges" DECIMAL(10,2),
    "maxCharges" DECIMAL(10,2),
    "fromRange" DECIMAL(10,2),
    "toRange" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vas_rate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rate_chart_modeId_idx" ON "rate_chart"("modeId");

-- CreateIndex
CREATE INDEX "rate_chart_item_rateChartId_idx" ON "rate_chart_item"("rateChartId");

-- CreateIndex
CREATE INDEX "rate_chart_item_modeId_idx" ON "rate_chart_item"("modeId");

-- CreateIndex
CREATE INDEX "rate_chart_item_fromZone_idx" ON "rate_chart_item"("fromZone");

-- CreateIndex
CREATE INDEX "rate_chart_item_toZone_idx" ON "rate_chart_item"("toZone");

-- CreateIndex
CREATE INDEX "vas_master_modeId_idx" ON "vas_master"("modeId");

-- CreateIndex
CREATE INDEX "vas_rate_rateChartId_idx" ON "vas_rate"("rateChartId");

-- CreateIndex
CREATE INDEX "vas_rate_vasMasterId_idx" ON "vas_rate"("vasMasterId");

-- CreateIndex
CREATE INDEX "vas_rate_modeId_idx" ON "vas_rate"("modeId");

-- AddForeignKey
ALTER TABLE "rate_chart" ADD CONSTRAINT "rate_chart_modeId_fkey" FOREIGN KEY ("modeId") REFERENCES "Mode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rate_chart_item" ADD CONSTRAINT "rate_chart_item_rateChartId_fkey" FOREIGN KEY ("rateChartId") REFERENCES "rate_chart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rate_chart_item" ADD CONSTRAINT "rate_chart_item_modeId_fkey" FOREIGN KEY ("modeId") REFERENCES "Mode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vas_master" ADD CONSTRAINT "vas_master_modeId_fkey" FOREIGN KEY ("modeId") REFERENCES "Mode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vas_rate" ADD CONSTRAINT "vas_rate_rateChartId_fkey" FOREIGN KEY ("rateChartId") REFERENCES "rate_chart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vas_rate" ADD CONSTRAINT "vas_rate_vasMasterId_fkey" FOREIGN KEY ("vasMasterId") REFERENCES "vas_master"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vas_rate" ADD CONSTRAINT "vas_rate_modeId_fkey" FOREIGN KEY ("modeId") REFERENCES "Mode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
