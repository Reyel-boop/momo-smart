import { TRPCError } from "@trpc/server";

import {
  isFrozenSection,
  isSingleTerm,
  learningAreaOf,
} from "~/server/lib/deped";
import type { PrismaClient } from "../../../generated/prisma";

type Db = PrismaClient;

const when = (d: Date) =>
  d.toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export type EncodingStatus = {
  /** False when the school set no schedule: teachers may type anytime. */
  scheduled: boolean;
  /** Per term 1–3: open now, and its window (if set). */
  terms: Array<{
    term: number;
    open: boolean;
    opensAt: Date | null;
    closesAt: Date | null;
  }>;
  /** One-term subjects (TLE) may be typed while any term is open. */
  singleTerm: boolean;
  /** The one term this class covers, when the admin set one. */
  classTerm: number | null;
  /** One of the 4 kept sections: nobody may edit its class record. */
  frozen: boolean;
};

/** Which terms a class may type grades for right now. */
export async function encodingStatus(
  db: Db,
  sectionId: string,
): Promise<EncodingStatus> {
  const section = await db.section.findUniqueOrThrow({
    where: { id: sectionId },
    select: {
      schoolId: true,
      gradingTerm: true,
      code: true,
      course: {
        select: { code: true, department: { select: { code: true } } },
      },
    },
  });
  const windows = section.schoolId
    ? await db.encodingWindow.findMany({
        where: { schoolId: section.schoolId },
      })
    : [];
  const now = Date.now();
  const scheduled = windows.length > 0;
  return {
    scheduled,
    singleTerm: isSingleTerm(learningAreaOf(section.course)),
    classTerm: section.gradingTerm,
    frozen: isFrozenSection(section.code),
    terms: [1, 2, 3].map((term) => {
      const w = windows.find((x) => x.term === term);
      return {
        term,
        open:
          !scheduled ||
          (!!w && w.opensAt.getTime() <= now && now <= w.closesAt.getTime()),
        opensAt: w?.opensAt ?? null,
        closesAt: w?.closesAt ?? null,
      };
    }),
  };
}

/** True when grades for this term (or, for TLE, any term) may be typed now. */
export function canEncode(s: EncodingStatus, term: number | null) {
  if (s.frozen) return false;
  if (!s.scheduled) return true;
  if (s.classTerm !== null) term = s.classTerm;
  if (s.singleTerm || term === null) return s.terms.some((t) => t.open);
  return s.terms.find((t) => t.term === term)?.open ?? false;
}

/** Stops grade typing outside the school's encoding schedule. */
export async function assertCanEncode(
  db: Db,
  sectionId: string,
  term: number | null,
) {
  const s = await encodingStatus(db, sectionId);
  if (s.frozen)
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "This class record is locked. Its grades are final.",
    });
  if (canEncode(s, term)) return;
  const t = s.singleTerm || term === null ? null : s.terms[term - 1];
  const next = (t ? [t] : s.terms)
    .filter((x) => x.opensAt && x.opensAt.getTime() > Date.now())
    .sort((a, b) => a.opensAt!.getTime() - b.opensAt!.getTime())[0];
  throw new TRPCError({
    code: "FORBIDDEN",
    message:
      `Grade encoding${t ? ` for Term ${t.term}` : ""} is closed.` +
      (next
        ? ` It opens ${when(next.opensAt!)}.`
        : " Ask your school admin to open it."),
  });
}
