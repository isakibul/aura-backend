-- AlterTable
ALTER TABLE "Order" ADD COLUMN "shippingName" TEXT,
ADD COLUMN "shippingPhone" TEXT,
ADD COLUMN "shippingAddress" TEXT,
ADD COLUMN "paymentMethod" TEXT NOT NULL DEFAULT 'COD';
