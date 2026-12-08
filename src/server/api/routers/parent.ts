/**
 * Parent portal: a parent (role PARENT) sees only the learners linked to
 * their account (ParentLink), never anyone else's: grades (the same report
 * card teachers see), attendance, and missing work.
 */
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { buildReportCard } from "~/server/api/routers/grading";
import { createTRPCRouter, parentProcedure } from "~/server/api/trpc";
import { cleanParentCode } from "~/server/lib/parent-code";
import { manilaDate } from "~/server/lib/student-qr";
import type { PrismaClient } from "../../../../generated/prisma";

async function assertMyChild(db: PrismaClient, parentId: string, studentId: string) {
  const link = await db.parentLink.findUnique({
    where: { parentId_studentId: { parentId, studentId } },
    select: { id: true },
  });
  if (!link) throw new TRPCError({ code: "FORBIDDEN", message: "This learner isn't linked to your account." });
}

export const parentRouter = createTRPCRouter({
  /** The parent's linked children. */
  children: parentProcedure.query(async ({ ctx }) => {
    const links = await ctx.db.parentLink.findMany({
      where: { parentId: ctx.session.user.id },
      orderBy: { createdAt: "asc" },
      select: {
        student: {
          select: {
            id: true,
            gradeLevel: true,
            section: { select: { name: true } },
            user: { select: { name: true } },
          },
        },
      },
    });
    return links.map((l) => ({
      id: l.student.id,
      name: l.student.user.name ?? "Learner",
      gradeLevel: l.student.gradeLevel,
      section: l.student.section?.name ?? null,
    }));
  }),

  /** Links another child with the code from their class adviser. */
  addChild: parentProcedure
    .input(z.object({ code: z.string().max(20) }))
    .mutation(async ({ ctx, input }) => {
      const student = await ctx.db.studentProfile.findUnique({
        where: { parentCode: cleanParentCode(input.code) },
        select: { id: true, user: { select: { name: true } } },
      });
      if (!student) throw new TRPCError({ code: "NOT_FOUND", message: "That code didn't match. Check it with the class adviser." });
      await ctx.db.parentLink.upsert({
        where: { parentId_studentId: { parentId: ctx.session.user.id, studentId: student.id } },
        create: { parentId: ctx.session.user.id, studentId: student.id },
        update: {},
      });
      return { name: student.user.name };
    }),

  /** One child's grades, attendance and missing work. */
  child: parentProcedure.input(z.object({ studentId: z.string() })).query(async ({ ctx, input }) => {
    await assertMyChild(ctx.db, ctx.session.user.id, input.studentId);
    const today = manilaDate();
    const y = today.getUTCMonth() >= 5 ? today.getUTCFullYear() : today.getUTCFullYear() - 1;
    const from = new Date(Date.UTC(y, 5, 1));
    const now = new Date();

    const [report, marks, missing, unitSets] = await Promise.all([
      buildReportCard(ctx.db, input.studentId).catch(() => null),
      ctx.db.dailyAttendance.findMany({
        where: { studentId: input.studentId, date: { gte: from } },
        orderBy: { date: "desc" },
        select: { date: true, status: true, scannedAt: true },
      }),
      // Past-due work with nothing turned in (or marked missing).
      ctx.db.assignment.findMany({
        where: {
          publishedAt: { not: null },
          dueAt: { lt: now },
          section: { enrollments: { some: { studentId: input.studentId, status: "ACTIVE" } } },
          OR: [
            { submissions: { none: { studentId: input.studentId } } },
            { submissions: { some: { studentId: input.studentId, status: { in: ["MISSING", "DRAFT"] } } } },
          ],
        },
        orderBy: { dueAt: "desc" },
        take: 30,
        select: { id: true, title: true, dueAt: true, section: { select: { course: { select: { name: true } } } } },
      }),
      // Unit Questions sets opened for the class but not finished.
      ctx.db.assessment.findMany({
        where: {
          unitId: { not: null },
          bankForUnitId: null,
          assignmentId: null,
          publishedAt: { not: null },
          NOT: [{ id: { startsWith: "reviewer-" } }, { id: { startsWith: "summative-" } }, { id: { startsWith: "exam-" } }],
          section: { enrollments: { some: { studentId: input.studentId, status: "ACTIVE" } } },
          attempts: { none: { studentId: input.studentId, status: { notIn: ["IN_PROGRESS", "VOIDED"] } } },
        },
        select: { id: true, title: true, section: { select: { course: { select: { name: true } } } } },
      }),
    ]);

    const count = (s: string) => marks.filter((m) => m.status === s).length;
    return {
      report,
      attendance: {
        days: marks.length,
        present: count("PRESENT") + count("TARDY"),
        late: count("TARDY"),
        absent: count("ABSENT") + count("EXCUSED"),
        recent: marks
          .filter((m) => m.status !== "PRESENT")
          .slice(0, 10)
          .map((m) => ({ date: m.date.toISOString().slice(0, 10), status: m.status, at: m.scannedAt })),
        today: marks.find((m) => m.date.getTime() === today.getTime()) ?? null,
      },
      missing: [
        ...missing.map((a) => ({ id: a.id, title: a.title, subject: a.section.course.name, due: a.dueAt })),
        ...unitSets.map((u) => ({ id: u.id, title: u.title, subject: u.section?.course.name ?? "", due: null })),
      ],
    };
  }),
});
