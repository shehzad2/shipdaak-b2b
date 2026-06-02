-- CreateTable
CREATE TABLE "PincodeList" (
    "id" SERIAL NOT NULL,
    "pincode" VARCHAR(6) NOT NULL,
    "city" VARCHAR(100),
    "state" VARCHAR(100),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PincodeList_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PincodeList_pincode_key" ON "PincodeList"("pincode");
