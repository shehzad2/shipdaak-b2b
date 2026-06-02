/*
  Warnings:

  - Added the required column `effectiveFrom` to the `rate_chart` table without a default value. This is not possible if the table is not empty.
  - Added the required column `effectiveFrom` to the `rate_chart_item` table without a default value. This is not possible if the table is not empty.
  - Added the required column `effectiveFrom` to the `vas_master` table without a default value. This is not possible if the table is not empty.
  - Added the required column `effectiveFrom` to the `vas_rate` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "rate_chart" ADD COLUMN     "effectiveFrom" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "effectiveTo" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "rate_chart_item" ADD COLUMN     "effectiveFrom" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "effectiveTo" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "vas_master" ADD COLUMN     "effectiveFrom" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "effectiveTo" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "vas_rate" ADD COLUMN     "effectiveFrom" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "effectiveTo" TIMESTAMP(3);
