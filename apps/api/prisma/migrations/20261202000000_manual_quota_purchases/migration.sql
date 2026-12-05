CREATE TYPE "ManualPurchaseStatus" AS ENUM ('PENDING', 'PAID', 'REJECTED');

ALTER TABLE "users"
  ADD COLUMN "purchased_review_credits" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "manual_quota_packages" (
  "id" UUID NOT NULL,
  "code" VARCHAR(40) NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "description" VARCHAR(300),
  "review_credits" INTEGER NOT NULL,
  "price_idr" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "manual_quota_packages_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "manual_payment_settings" (
  "id" VARCHAR(20) NOT NULL DEFAULT 'default',
  "bank_name" VARCHAR(100) NOT NULL,
  "account_name" VARCHAR(100) NOT NULL,
  "account_number" VARCHAR(50) NOT NULL,
  "instructions" VARCHAR(1000),
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "manual_payment_settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "manual_quota_purchases" (
  "id" UUID NOT NULL,
  "order_number" VARCHAR(40) NOT NULL,
  "user_id" UUID NOT NULL,
  "package_code" VARCHAR(40) NOT NULL,
  "package_name" VARCHAR(100) NOT NULL,
  "review_credits" INTEGER NOT NULL,
  "amount_idr" INTEGER NOT NULL,
  "status" "ManualPurchaseStatus" NOT NULL DEFAULT 'PENDING',
  "bank_name_snapshot" VARCHAR(100) NOT NULL,
  "account_name_snapshot" VARCHAR(100) NOT NULL,
  "account_number_snapshot" VARCHAR(50) NOT NULL,
  "instructions_snapshot" VARCHAR(1000),
  "payer_name" VARCHAR(100),
  "transfer_reference" VARCHAR(150),
  "submitted_at" TIMESTAMP(3),
  "admin_note" VARCHAR(500),
  "confirmed_by" UUID,
  "confirmed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "manual_quota_purchases_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "manual_quota_packages_code_key" ON "manual_quota_packages"("code");
CREATE INDEX "manual_quota_packages_active_created_at_idx" ON "manual_quota_packages"("active", "created_at");
CREATE UNIQUE INDEX "manual_quota_purchases_order_number_key" ON "manual_quota_purchases"("order_number");
CREATE INDEX "manual_quota_purchases_user_id_created_at_idx" ON "manual_quota_purchases"("user_id", "created_at");
CREATE INDEX "manual_quota_purchases_status_created_at_idx" ON "manual_quota_purchases"("status", "created_at");

ALTER TABLE "manual_quota_purchases"
  ADD CONSTRAINT "manual_quota_purchases_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
