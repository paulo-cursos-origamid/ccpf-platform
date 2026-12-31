-- AlterTable
ALTER TABLE "LedgerEntry" ADD COLUMN     "effectiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "LedgerEntry_tenantId_userId_effectiveAt_idx" ON "LedgerEntry"("tenantId", "userId", "effectiveAt");

-- Backfill: preserve the original accounting date.
-- Estornos e referências sem data de negócio preservam a data de criação.
UPDATE "LedgerEntry"
SET "effectiveAt" = "createdAt";

-- Receitas e despesas respeitam a data financeira da transação.
UPDATE "LedgerEntry" AS le
SET "effectiveAt" = t."date"
FROM "Transaction" AS t
WHERE le."referenceType" = 'TRANSACTION'
  AND le."referenceId" = t."id"
  AND le."tenantId" = t."tenantId";

-- Transferências respeitam a data da operação.
UPDATE "LedgerEntry" AS le
SET "effectiveAt" = tr."createdAt"
FROM "Transfer" AS tr
WHERE le."referenceType" = 'TRANSFER'
  AND le."referenceId" = tr."id"
  AND le."tenantId" = tr."tenantId";

-- Ajustes iniciais respeitam a criação da conta.
UPDATE "LedgerEntry" AS le
SET "effectiveAt" = a."createdAt"
FROM "Account" AS a
WHERE le."referenceType" = 'ADJUSTMENT'
  AND le."referenceId" = a."id"
  AND le."accountId" = a."id"
  AND le."tenantId" = a."tenantId";

-- Pagamentos de fatura respeitam a data da liquidação.
UPDATE "LedgerEntry" AS le
SET "effectiveAt" = s."settledAt"
FROM "FinancialObligationSettlement" AS s
WHERE le."referenceType" = 'CREDIT_CARD_INVOICE_PAYMENT'
  AND le."referenceId" = s."id"
  AND le."tenantId" = s."tenantId";
