-- Vincula uma operação de veículo à compra correspondente no módulo de cartões.
-- A chave composta garante que a compra pertença ao mesmo Tenant da operação.

ALTER TABLE "VehicleOperation"
ADD COLUMN "creditCardPurchaseId" TEXT;

CREATE UNIQUE INDEX "VehicleOperation_creditCardPurchaseId_tenantId_key"
ON "VehicleOperation"("creditCardPurchaseId", "tenantId");

ALTER TABLE "VehicleOperation"
ADD CONSTRAINT "VehicleOperation_creditCardPurchaseId_tenantId_fkey"
FOREIGN KEY ("creditCardPurchaseId", "tenantId")
REFERENCES "CreditCardPurchase"("id", "tenantId")
ON DELETE RESTRICT
ON UPDATE CASCADE;
