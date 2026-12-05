ALTER TABLE "manual_payment_settings"
  ALTER COLUMN "bank_name" DROP NOT NULL,
  ALTER COLUMN "account_name" DROP NOT NULL,
  ALTER COLUMN "account_number" DROP NOT NULL,
  ADD COLUMN "qris_file_key" VARCHAR(255);

ALTER TABLE "manual_quota_purchases"
  ALTER COLUMN "bank_name_snapshot" DROP NOT NULL,
  ALTER COLUMN "account_name_snapshot" DROP NOT NULL,
  ALTER COLUMN "account_number_snapshot" DROP NOT NULL,
  ADD COLUMN "qris_file_key_snapshot" VARCHAR(255);
