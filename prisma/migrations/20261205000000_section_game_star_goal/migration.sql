-- TLE grade: game stars that count as a full Performance Task score.
ALTER TABLE "Section" ADD COLUMN IF NOT EXISTS "gameStarGoal" INTEGER NOT NULL DEFAULT 60;
