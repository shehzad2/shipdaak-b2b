/*
  Warnings:

  - Added the required column `type` to the `vas_master` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "vas_master" ADD COLUMN     "category" TEXT,
ADD COLUMN     "type" TEXT NOT NULL;
