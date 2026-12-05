ALTER TABLE "users"
  ADD COLUMN "terms_version" VARCHAR(50),
  ADD COLUMN "terms_accepted_at" TIMESTAMP(3),
  ADD COLUMN "privacy_notice_version" VARCHAR(50),
  ADD COLUMN "privacy_notice_accepted_at" TIMESTAMP(3),
  ADD COLUMN "adult_confirmed_at" TIMESTAMP(3);

