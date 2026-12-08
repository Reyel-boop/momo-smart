-- Attendance texts to parents through the teacher's Android phone.
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "parentPhone" TEXT;
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "parentSmsConsent" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "DailyAttendance" ADD COLUMN IF NOT EXISTS "smsSentAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "SmsGateway" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "login"       TEXT NOT NULL,
  "secret"      TEXT NOT NULL,
  "sendArrival" BOOLEAN NOT NULL DEFAULT true,
  "sendAbsent"  BOOLEAN NOT NULL DEFAULT true,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SmsGateway_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SmsGateway_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "SmsGateway_userId_key" ON "SmsGateway"("userId");
