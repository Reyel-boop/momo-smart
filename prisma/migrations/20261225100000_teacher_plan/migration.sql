ALTER TABLE "TeacherProfile" ADD COLUMN IF NOT EXISTS "plan" TEXT NOT NULL DEFAULT 'FREE';
ALTER TABLE "TeacherProfile" ADD COLUMN IF NOT EXISTS "planUntil" TIMESTAMP(3);
-- Teachers who joined before plans keep everything free.
UPDATE "TeacherProfile" SET "plan" = 'LEGACY' WHERE "plan" = 'FREE';
