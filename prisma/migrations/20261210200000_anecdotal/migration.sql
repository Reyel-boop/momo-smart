CREATE TABLE IF NOT EXISTS "AnecdotalRecord" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "place" TEXT NOT NULL DEFAULT '',
    "incident" TEXT NOT NULL,
    "interpretation" TEXT NOT NULL DEFAULT '',
    "actionTaken" TEXT NOT NULL DEFAULT '',
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnecdotalRecord_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AnecdotalRecord_studentId_date_idx" ON "AnecdotalRecord"("studentId", "date");
ALTER TABLE "AnecdotalRecord" ADD CONSTRAINT "AnecdotalRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
