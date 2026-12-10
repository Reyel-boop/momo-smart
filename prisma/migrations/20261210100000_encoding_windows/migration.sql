CREATE TABLE IF NOT EXISTS "EncodingWindow" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "term" INTEGER NOT NULL,
    "opensAt" TIMESTAMP(3) NOT NULL,
    "closesAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EncodingWindow_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "EncodingWindow_schoolId_term_key" ON "EncodingWindow"("schoolId", "term");
ALTER TABLE "EncodingWindow" ADD CONSTRAINT "EncodingWindow_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
