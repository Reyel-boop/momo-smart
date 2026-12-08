/**
 * Advisory class attendance and School Form 2 (Daily Attendance Report of
 * Learners). The class adviser scans each learner's Momo QR in the morning
 * (or marks by hand), then finishes the day: everyone not scanned is
 * absent. SF2 for a month is made from those days.
 */
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { createTRPCRouter, studentProcedure, teacherProcedure } from "~/server/api/trpc";
import { dateOf, manilaDate, readStudentQr, studentQr } from "~/server/lib/student-qr";
import type { PrismaClient } from "../../../../generated/prisma";

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const statuses = ["PRESENT", "ABSENT", "TARDY", "EXCUSED"] as const;

/** The adviser's section, or a clear error if they haven't chosen one. */
async function myHomeroom(db: PrismaClient, userId: string) {
  const room = await db.homeroom.findFirst({
    where: { adviserId: userId },
    select: { id: true, name: true, gradeLevel: true, schoolId: true },
  });
  if (!room) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Choose your advisory section first.",
    });
  }
  return room;
}

async function learnersOf(db: PrismaClient, homeroomId: string) {
  return db.studentProfile.findMany({
    where: { sectionId: homeroomId, user: { isActive: true } },
    select: {
      id: true,
      studentNumber: true,
      sex: true,
      photoUrl: true,
      user: { select: { name: true, image: true } },
    },
    orderBy: { user: { name: "asc" } },
  });
}

export const advisoryRouter = createTRPCRouter({
  /** The teacher's advisory section, and the school's sections to choose from. */
  mine: teacherProcedure.query(async ({ ctx }) => {
    const schoolId = ctx.session.user.schoolId;
    const [mine, rooms] = await Promise.all([
      ctx.db.homeroom.findFirst({
        where: { adviserId: ctx.session.user.id },
        select: { id: true, name: true, gradeLevel: true },
      }),
      schoolId
        ? ctx.db.homeroom.findMany({
            where: { schoolId },
            select: {
              id: true,
              name: true,
              gradeLevel: true,
              adviser: { select: { name: true } },
              _count: { select: { students: true } },
            },
            orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
          })
        : Promise.resolve([]),
    ]);
    return { mine, rooms, today: manilaDate().toISOString().slice(0, 10) };
  }),

  /** Become the adviser of a section (one section per adviser). */
  claim: teacherProcedure
    .input(z.object({ homeroomId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.homeroom.findFirst({
        where: { id: input.homeroomId, schoolId: ctx.session.user.schoolId ?? "" },
        select: { id: true, adviserId: true },
      });
      if (!room) throw new TRPCError({ code: "NOT_FOUND", message: "Section not found." });
      if (room.adviserId && room.adviserId !== ctx.session.user.id) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Another teacher is already the adviser of this section. Ask the school admin to change it.",
        });
      }
      await ctx.db.$transaction([
        ctx.db.homeroom.updateMany({
          where: { adviserId: ctx.session.user.id, id: { not: room.id } },
          data: { adviserId: null },
        }),
        ctx.db.homeroom.update({ where: { id: room.id }, data: { adviserId: ctx.session.user.id } }),
      ]);
      return { ok: true };
    }),

  /** One day's list: every learner with their mark (null = not scanned yet). */
  day: teacherProcedure.input(z.object({ date: ymd })).query(async ({ ctx, input }) => {
    const room = await myHomeroom(ctx.db, ctx.session.user.id);
    const date = dateOf(input.date);
    const [learners, marks] = await Promise.all([
      learnersOf(ctx.db, room.id),
      ctx.db.dailyAttendance.findMany({
        where: { homeroomId: room.id, date },
        select: { studentId: true, status: true, scannedAt: true },
      }),
    ]);
    const byStudent = new Map(marks.map((m) => [m.studentId, m]));
    return {
      room,
      learners: learners.map((l) => ({
        id: l.id,
        name: l.user.name ?? l.studentNumber,
        lrn: l.studentNumber,
        sex: l.sex,
        photo: l.photoUrl ?? l.user.image,
        status: byStudent.get(l.id)?.status ?? null,
        scannedAt: byStudent.get(l.id)?.scannedAt ?? null,
      })),
    };
  }),

  /** A scanned QR: marks the learner present (or late) for the day. */
  scan: teacherProcedure
    .input(z.object({ code: z.string().max(200), date: ymd, late: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const studentId = readStudentQr(input.code);
      if (!studentId) {
        return { ok: false as const, message: "Not a Momo QR. Ask the learner to open My QR in Momo." };
      }
      const learner = await ctx.db.studentProfile.findUnique({
        where: { id: studentId },
        select: { id: true, sectionId: true, studentNumber: true, user: { select: { name: true } } },
      });
      const name = learner?.user.name ?? learner?.studentNumber ?? "This learner";
      if (learner?.sectionId !== room.id) {
        return { ok: false as const, message: `${name} is not in ${room.name}.` };
      }
      const date = dateOf(input.date);
      const before = await ctx.db.dailyAttendance.findUnique({
        where: { studentId_date: { studentId, date } },
        select: { status: true },
      });
      const status = input.late ? "TARDY" : "PRESENT";
      await ctx.db.dailyAttendance.upsert({
        where: { studentId_date: { studentId, date } },
        create: { homeroomId: room.id, studentId, date, status, scannedAt: new Date(), markedById: ctx.session.user.id },
        update: { status, scannedAt: new Date(), markedById: ctx.session.user.id },
      });
      return { ok: true as const, studentId, name, status, again: before?.status === status };
    }),

  /** Marks one learner by hand. */
  mark: teacherProcedure
    .input(z.object({ studentId: z.string(), date: ymd, status: z.enum(statuses).nullable() }))
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const learner = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: { id: true },
      });
      if (!learner) throw new TRPCError({ code: "NOT_FOUND", message: "Learner not in your section." });
      const date = dateOf(input.date);
      if (input.status === null) {
        await ctx.db.dailyAttendance.deleteMany({ where: { studentId: input.studentId, date } });
      } else {
        await ctx.db.dailyAttendance.upsert({
          where: { studentId_date: { studentId: input.studentId, date } },
          create: { homeroomId: room.id, studentId: input.studentId, date, status: input.status, markedById: ctx.session.user.id },
          update: { status: input.status, markedById: ctx.session.user.id },
        });
      }
      return { ok: true };
    }),

  /** Ends the day: every learner not scanned or marked is absent. */
  finishDay: teacherProcedure.input(z.object({ date: ymd })).mutation(async ({ ctx, input }) => {
    const room = await myHomeroom(ctx.db, ctx.session.user.id);
    const date = dateOf(input.date);
    const learners = await learnersOf(ctx.db, room.id);
    const result = await ctx.db.dailyAttendance.createMany({
      data: learners.map((l) => ({
        homeroomId: room.id,
        studentId: l.id,
        date,
        status: "ABSENT" as const,
        markedById: ctx.session.user.id,
      })),
      skipDuplicates: true,
    });
    return { absent: result.count };
  }),

  /** Sets a learner's sex for SF2's Male / Female lists. */
  setSex: teacherProcedure
    .input(z.object({ studentId: z.string(), sex: z.enum(["M", "F"]) }))
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const updated = await ctx.db.studentProfile.updateMany({
        where: { id: input.studentId, sectionId: room.id },
        data: { sex: input.sex },
      });
      if (!updated.count) throw new TRPCError({ code: "NOT_FOUND", message: "Learner not in your section." });
      return { ok: true };
    }),

  /** Everything School Form 2 needs for one month. */
  sf2: teacherProcedure
    .input(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }))
    .query(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const [y, m] = input.month.split("-").map(Number) as [number, number];
      const from = new Date(Date.UTC(y, m - 1, 1));
      const to = new Date(Date.UTC(y, m, 1));
      const [school, learners, marks, adviser] = await Promise.all([
        ctx.db.school.findUnique({ where: { id: room.schoolId }, select: { name: true, depedId: true, address: true } }),
        learnersOf(ctx.db, room.id),
        ctx.db.dailyAttendance.findMany({
          where: { homeroomId: room.id, date: { gte: from, lt: to } },
          select: { studentId: true, date: true, status: true },
        }),
        ctx.db.user.findUnique({ where: { id: ctx.session.user.id }, select: { name: true, title: true } }),
      ]);
      // Weekdays of the month; a day "had class" if any attendance was taken.
      const weekdays: string[] = [];
      for (let d = new Date(from); d < to; d = new Date(d.getTime() + 86_400_000)) {
        const dow = d.getUTCDay();
        if (dow !== 0 && dow !== 6) weekdays.push(d.toISOString().slice(0, 10));
      }
      const schoolDays = [...new Set(marks.map((x) => x.date.toISOString().slice(0, 10)))].sort();
      const byStudent = new Map<string, Record<string, string>>();
      for (const x of marks) {
        const row = byStudent.get(x.studentId) ?? {};
        row[x.date.toISOString().slice(0, 10)] = x.status;
        byStudent.set(x.studentId, row);
      }
      return {
        school,
        room: { name: room.name, gradeLevel: room.gradeLevel },
        adviser: [adviser?.title, adviser?.name].filter(Boolean).join(" "),
        month: input.month,
        weekdays,
        schoolDays,
        learners: learners.map((l) => ({
          id: l.id,
          name: l.user.name ?? l.studentNumber,
          lrn: l.studentNumber,
          sex: l.sex,
          days: byStudent.get(l.id) ?? {},
        })),
      };
    }),

  /** The signed-in student's attendance QR. */
  myQr: studentProcedure.query(async ({ ctx }) => {
    const me = await ctx.db.studentProfile.findUnique({
      where: { id: ctx.studentId },
      select: { studentNumber: true, user: { select: { name: true } }, section: { select: { name: true, gradeLevel: true } } },
    });
    return {
      code: studentQr(ctx.studentId),
      name: me?.user.name ?? "",
      lrn: me?.studentNumber ?? "",
      section: me?.section ? `Grade ${me.section.gradeLevel} – ${me.section.name}` : null,
    };
  }),
});
