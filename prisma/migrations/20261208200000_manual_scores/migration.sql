-- Hand-kept score columns (class record) counted in the DepEd grade.
CREATE TABLE IF NOT EXISTS "ManualItem" (
  "id"          TEXT NOT NULL,
  "sectionId"   TEXT NOT NULL,
  "title"       TEXT NOT NULL,
  "component"   TEXT NOT NULL,
  "term"        INTEGER NOT NULL DEFAULT 1,
  "maxPoints"   DOUBLE PRECISION NOT NULL,
  "createdById" TEXT,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ManualItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ManualItem_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ManualItem_sectionId_idx" ON "ManualItem"("sectionId");

CREATE TABLE IF NOT EXISTS "ManualScore" (
  "id"        TEXT NOT NULL,
  "itemId"    TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "score"     DOUBLE PRECISION NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ManualScore_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ManualScore_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "ManualItem"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ManualScore_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ManualScore_itemId_studentId_key" ON "ManualScore"("itemId", "studentId");
CREATE INDEX IF NOT EXISTS "ManualScore_studentId_idx" ON "ManualScore"("studentId");
