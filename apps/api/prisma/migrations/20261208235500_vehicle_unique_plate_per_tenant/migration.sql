DROP INDEX "Vehicle_tenantId_plate_idx";
CREATE UNIQUE INDEX "Vehicle_tenantId_plate_key" ON "Vehicle"("tenantId", "plate");
