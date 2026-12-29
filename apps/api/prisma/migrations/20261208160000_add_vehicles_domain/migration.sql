-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('CAR', 'MOTORCYCLE', 'UTILITY', 'TRUCK', 'BUS', 'OTHER');

-- CreateEnum
CREATE TYPE "VehicleFuelType" AS ENUM ('GASOLINE', 'ETHANOL', 'FLEX', 'DIESEL', 'GNV', 'ELECTRIC', 'HYBRID', 'OTHER');

-- CreateEnum
CREATE TYPE "VehicleTransmission" AS ENUM ('MANUAL', 'AUTOMATIC', 'CVT', 'SEMI_AUTOMATIC', 'OTHER');

-- CreateEnum
CREATE TYPE "VehicleOperationType" AS ENUM ('FUELING', 'MAINTENANCE', 'EXPENSE', 'OTHER');

-- CreateEnum
CREATE TYPE "VehicleMaintenanceType" AS ENUM ('MECHANICAL', 'ELECTRICAL', 'TIRE_SHOP', 'BODYWORK_PAINT', 'OIL_CHANGE', 'ALIGNMENT_BALANCING', 'BRAKES', 'SUSPENSION', 'ENGINE', 'AIR_CONDITIONING', 'PREVENTIVE_INSPECTION', 'GLASS_ACCESSORIES', 'CLEANING', 'DOCUMENTATION', 'OTHER');

-- CreateEnum
CREATE TYPE "VehicleExpenseCategory" AS ENUM ('IPVA', 'LICENSING', 'INSURANCE', 'PARKING', 'TOLL', 'WASHING', 'FINE', 'OTHER');

-- CreateEnum
CREATE TYPE "VehicleOperationStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELED');

-- CreateEnum
CREATE TYPE "VehicleFinancialStatus" AS ENUM ('NOT_APPLICABLE', 'PENDING', 'PAID', 'REVERSED');

-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "plate" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "version" TEXT,
    "manufactureYear" INTEGER,
    "modelYear" INTEGER,
    "color" TEXT,
    "type" "VehicleType" NOT NULL DEFAULT 'CAR',
    "fuelType" "VehicleFuelType" NOT NULL DEFAULT 'FLEX',
    "transmission" "VehicleTransmission",
    "renavam" TEXT,
    "chassis" TEXT,
    "currentOdometer" INTEGER NOT NULL DEFAULT 0,
    "acquisitionDate" TIMESTAMP(3),
    "acquisitionValue" DECIMAL(12,2),
    "ipvaDueDate" TIMESTAMP(3),
    "licensingDueDate" TIMESTAMP(3),
    "insuranceDueDate" TIMESTAMP(3),
    "responsible" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleOperation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "VehicleOperationType" NOT NULL,
    "status" "VehicleOperationStatus" NOT NULL DEFAULT 'COMPLETED',
    "financialStatus" "VehicleFinancialStatus" NOT NULL DEFAULT 'NOT_APPLICABLE',
    "date" TIMESTAMP(3) NOT NULL,
    "odometer" INTEGER,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "amount" DECIMAL(12,2),
    "liters" DECIMAL(10,3),
    "pricePerLiter" DECIMAL(10,3),
    "fullTank" BOOLEAN,
    "station" TEXT,
    "maintenanceType" "VehicleMaintenanceType",
    "workshop" TEXT,
    "partsCost" DECIMAL(12,2),
    "laborCost" DECIMAL(12,2),
    "nextMaintenanceDate" TIMESTAMP(3),
    "nextMaintenanceOdometer" INTEGER,
    "warrantyUntil" TIMESTAMP(3),
    "expenseCategory" "VehicleExpenseCategory",
    "transactionId" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleOperation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Vehicle_tenantId_active_deletedAt_idx" ON "Vehicle"("tenantId", "active", "deletedAt");

-- CreateIndex
CREATE INDEX "Vehicle_tenantId_plate_idx" ON "Vehicle"("tenantId", "plate");

-- CreateIndex
CREATE INDEX "Vehicle_tenantId_deletedAt_idx" ON "Vehicle"("tenantId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_id_tenantId_key" ON "Vehicle"("id", "tenantId");

-- CreateIndex
CREATE INDEX "VehicleOperation_tenantId_vehicleId_date_idx" ON "VehicleOperation"("tenantId", "vehicleId", "date");

-- CreateIndex
CREATE INDEX "VehicleOperation_tenantId_type_date_idx" ON "VehicleOperation"("tenantId", "type", "date");

-- CreateIndex
CREATE INDEX "VehicleOperation_tenantId_financialStatus_date_idx" ON "VehicleOperation"("tenantId", "financialStatus", "date");

-- CreateIndex
CREATE INDEX "VehicleOperation_tenantId_deletedAt_idx" ON "VehicleOperation"("tenantId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleOperation_transactionId_tenantId_key" ON "VehicleOperation"("transactionId", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_id_tenantId_key" ON "Transaction"("id", "tenantId");

-- AddForeignKey
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleOperation" ADD CONSTRAINT "VehicleOperation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleOperation" ADD CONSTRAINT "VehicleOperation_vehicleId_tenantId_fkey" FOREIGN KEY ("vehicleId", "tenantId") REFERENCES "Vehicle"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleOperation" ADD CONSTRAINT "VehicleOperation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleOperation" ADD CONSTRAINT "VehicleOperation_transactionId_tenantId_fkey" FOREIGN KEY ("transactionId", "tenantId") REFERENCES "Transaction"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

