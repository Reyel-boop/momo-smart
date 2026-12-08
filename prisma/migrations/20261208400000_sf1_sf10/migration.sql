-- School Forms 1 and 10: learner details and the school's region/division/district.
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "info" JSONB;
ALTER TABLE "School" ADD COLUMN IF NOT EXISTS "region" TEXT;
ALTER TABLE "School" ADD COLUMN IF NOT EXISTS "division" TEXT;
ALTER TABLE "School" ADD COLUMN IF NOT EXISTS "district" TEXT;
