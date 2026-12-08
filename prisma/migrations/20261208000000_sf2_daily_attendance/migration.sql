-- School Form 2: learner sex, section advisers, daily attendance.
ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "sex" TEXT;

ALTER TABLE "Homeroom" ADD COLUMN IF NOT EXISTS "adviserId" TEXT;
DO $$ BEGIN
  ALTER TABLE "Homeroom" ADD CONSTRAINT "Homeroom_adviserId_fkey"
    FOREIGN KEY ("adviserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "DailyAttendance" (
  "id"         TEXT NOT NULL,
  "homeroomId" TEXT NOT NULL,
  "studentId"  TEXT NOT NULL,
  "date"       DATE NOT NULL,
  "status"     "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',
  "scannedAt"  TIMESTAMP(3),
  "markedById" TEXT,
  "updatedAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DailyAttendance_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DailyAttendance_homeroomId_fkey" FOREIGN KEY ("homeroomId") REFERENCES "Homeroom"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DailyAttendance_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "DailyAttendance_studentId_date_key" ON "DailyAttendance"("studentId", "date");
CREATE INDEX IF NOT EXISTS "DailyAttendance_homeroomId_date_idx" ON "DailyAttendance"("homeroomId", "date");
