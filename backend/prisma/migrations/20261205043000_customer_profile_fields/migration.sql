-- CreateEnum
CREATE TYPE "PaymentTerms" AS ENUM ('DUE_ON_RECEIPT', 'NET_7', 'NET_15', 'NET_30', 'NET_45', 'NET_60');

-- CreateEnum
CREATE TYPE "PreferredPaymentMethod" AS ENUM ('CARD', 'BANK_ACCOUNT', 'DIRECT_DEBIT');

-- AlterTable
ALTER TABLE "Customer"
ADD COLUMN "companyName" TEXT,
ADD COLUMN "phone" TEXT,
ADD COLUMN "taxId" TEXT,
ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'usd',
ADD COLUMN "paymentTerms" "PaymentTerms" NOT NULL DEFAULT 'NET_30',
ADD COLUMN "paymentMethod" "PreferredPaymentMethod",
ADD COLUMN "externalRef" TEXT,
ADD COLUMN "notes" TEXT,
ADD COLUMN "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "billingStreet" TEXT,
ADD COLUMN "billingCity" TEXT,
ADD COLUMN "billingState" TEXT,
ADD COLUMN "billingPostalCode" TEXT,
ADD COLUMN "billingCountry" TEXT,
ADD COLUMN "shippingStreet" TEXT,
ADD COLUMN "shippingCity" TEXT,
ADD COLUMN "shippingState" TEXT,
ADD COLUMN "shippingPostalCode" TEXT,
ADD COLUMN "shippingCountry" TEXT;

-- Backfill required name for existing rows
UPDATE "Customer" SET "name" = split_part("email", '@', 1) WHERE "name" IS NULL OR "name" = '';

-- Make name required
ALTER TABLE "Customer" ALTER COLUMN "name" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Customer_accountId_externalRef_idx" ON "Customer"("accountId", "externalRef");
