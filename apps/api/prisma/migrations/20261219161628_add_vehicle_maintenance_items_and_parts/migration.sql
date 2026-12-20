/*
  Warnings:

  - A unique constraint covering the columns `[id,tenantId]` on the table `VehicleOperation` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "VehicleMaintenanceItem" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleOperationId" TEXT NOT NULL,
    "maintenanceType" "VehicleMaintenanceType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "laborCost" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "nextMaintenanceDate" TIMESTAMP(3),
    "nextMaintenanceOdometer" INTEGER,
    "laborWarrantyUntil" TIMESTAMP(3),
    "laborWarrantyUntilOdometer" INTEGER,
    "laborWarrantyTerms" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleMaintenanceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleMaintenancePart" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "maintenanceItemId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "manufacturer" TEXT,
    "partNumber" TEXT,
    "supplier" TEXT,
    "quantity" DECIMAL(10,3) NOT NULL DEFAULT 1,
    "unitCost" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "warrantyUntil" TIMESTAMP(3),
    "warrantyUntilOdometer" INTEGER,
    "warrantyTerms" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleMaintenancePart_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VehicleMaintenanceItem_tenantId_vehicleOperationId_idx" ON "VehicleMaintenanceItem"("tenantId", "vehicleOperationId");

-- CreateIndex
CREATE INDEX "VehicleMaintenanceItem_tenantId_maintenanceType_idx" ON "VehicleMaintenanceItem"("tenantId", "maintenanceType");

-- CreateIndex
CREATE INDEX "VehicleMaintenanceItem_tenantId_nextMaintenanceDate_idx" ON "VehicleMaintenanceItem"("tenantId", "nextMaintenanceDate");

-- CreateIndex
CREATE INDEX "VehicleMaintenanceItem_tenantId_nextMaintenanceOdometer_idx" ON "VehicleMaintenanceItem"("tenantId", "nextMaintenanceOdometer");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleMaintenanceItem_id_tenantId_key" ON "VehicleMaintenanceItem"("id", "tenantId");

-- CreateIndex
CREATE INDEX "VehicleMaintenancePart_tenantId_maintenanceItemId_idx" ON "VehicleMaintenancePart"("tenantId", "maintenanceItemId");

-- CreateIndex
CREATE INDEX "VehicleMaintenancePart_tenantId_warrantyUntil_idx" ON "VehicleMaintenancePart"("tenantId", "warrantyUntil");

-- CreateIndex
CREATE INDEX "VehicleMaintenancePart_tenantId_warrantyUntilOdometer_idx" ON "VehicleMaintenancePart"("tenantId", "warrantyUntilOdometer");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleOperation_id_tenantId_key" ON "VehicleOperation"("id", "tenantId");

-- AddForeignKey
ALTER TABLE "VehicleMaintenanceItem" ADD CONSTRAINT "VehicleMaintenanceItem_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleMaintenanceItem" ADD CONSTRAINT "VehicleMaintenanceItem_vehicleOperationId_tenantId_fkey" FOREIGN KEY ("vehicleOperationId", "tenantId") REFERENCES "VehicleOperation"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleMaintenancePart" ADD CONSTRAINT "VehicleMaintenancePart_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleMaintenancePart" ADD CONSTRAINT "VehicleMaintenancePart_maintenanceItemId_tenantId_fkey" FOREIGN KEY ("maintenanceItemId", "tenantId") REFERENCES "VehicleMaintenanceItem"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;
