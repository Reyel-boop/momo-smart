-- Parent portal: PARENT role, a parent code per learner, parent-child links.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'PARENT';

ALTER TABLE "StudentProfile" ADD COLUMN IF NOT EXISTS "parentCode" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "StudentProfile_parentCode_key" ON "StudentProfile"("parentCode");

CREATE TABLE IF NOT EXISTS "ParentLink" (
  "id"        TEXT NOT NULL,
  "parentId"  TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ParentLink_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ParentLink_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ParentLink_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ParentLink_parentId_studentId_key" ON "ParentLink"("parentId", "studentId");
CREATE INDEX IF NOT EXISTS "ParentLink_studentId_idx" ON "ParentLink"("studentId");
