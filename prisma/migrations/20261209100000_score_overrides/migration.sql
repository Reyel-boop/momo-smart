-- Class record: scores the teacher types over Momo's own columns.
CREATE TABLE IF NOT EXISTS "ScoreOverride" (
  "id"        TEXT NOT NULL,
  "sectionId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "columnId"  TEXT NOT NULL,
  "score"     DOUBLE PRECISION NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ScoreOverride_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ScoreOverride_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ScoreOverride_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ScoreOverride_sectionId_studentId_columnId_key" ON "ScoreOverride"("sectionId", "studentId", "columnId");
CREATE INDEX IF NOT EXISTS "ScoreOverride_studentId_idx" ON "ScoreOverride"("studentId");

-- Class record: grades from online courses ("ONLINE") or typed by hand only ("MANUAL").
ALTER TABLE "Section" ADD COLUMN IF NOT EXISTS "gradeSource" TEXT NOT NULL DEFAULT 'ONLINE';
