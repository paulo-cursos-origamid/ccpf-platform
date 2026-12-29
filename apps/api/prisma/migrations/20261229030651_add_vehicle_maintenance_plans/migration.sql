-- AlterTable
ALTER TABLE "VehicleOperation" ADD COLUMN     "maintenancePlanId" TEXT;

-- CreateTable
CREATE TABLE "VehicleMaintenancePlan" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "maintenanceType" "VehicleMaintenanceType",
    "description" TEXT,
    "intervalKm" INTEGER,
    "intervalMonths" INTEGER,
    "lastPerformedAt" TIMESTAMP(3) NOT NULL,
    "lastPerformedOdometer" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleMaintenancePlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VehicleMaintenancePlan_tenantId_vehicleId_active_idx" ON "VehicleMaintenancePlan"("tenantId", "vehicleId", "active");

-- CreateIndex
CREATE INDEX "VehicleMaintenancePlan_tenantId_active_idx" ON "VehicleMaintenancePlan"("tenantId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleMaintenancePlan_id_tenantId_key" ON "VehicleMaintenancePlan"("id", "tenantId");

-- CreateIndex
CREATE INDEX "VehicleOperation_tenantId_maintenancePlanId_idx" ON "VehicleOperation"("tenantId", "maintenancePlanId");

-- AddForeignKey
ALTER TABLE "VehicleOperation" ADD CONSTRAINT "VehicleOperation_maintenancePlanId_tenantId_fkey" FOREIGN KEY ("maintenancePlanId", "tenantId") REFERENCES "VehicleMaintenancePlan"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleMaintenancePlan" ADD CONSTRAINT "VehicleMaintenancePlan_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleMaintenancePlan" ADD CONSTRAINT "VehicleMaintenancePlan_vehicleId_tenantId_fkey" FOREIGN KEY ("vehicleId", "tenantId") REFERENCES "Vehicle"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;
