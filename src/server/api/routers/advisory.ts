/**
 * Advisory class attendance and School Form 2 (Daily Attendance Report of
 * Learners). The class adviser scans each learner's Momo QR in the morning
 * (or marks by hand), then finishes the day: everyone not scanned is
 * absent. SF2 for a month is made from those days.
 */
import { LEARNING_AREAS } from "~/server/lib/deped";
import { TRPCError } from "@trpc/server";
import { after } from "next/server";
import { z } from "zod";

import {
  createTRPCRouter,
  studentProcedure,
  teacherProcedure,
} from "~/server/api/trpc";
import { buildReportCard } from "~/server/api/routers/grading";
import { learnerInfo, readInfo, recordName } from "~/lib/learner-info";
import { newParentCode } from "~/server/lib/parent-code";
import {
  phMobile,
  sealSecret,
  sendThroughPhone,
  textParents,
} from "~/server/lib/parent-sms";
import {
  dateOf,
  manilaDate,
  readStudentQr,
  studentQr,
} from "~/server/lib/student-qr";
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
  const rows = await db.studentProfile.findMany({
    where: { sectionId: homeroomId, user: { isActive: true } },
    select: {
      id: true,
      studentNumber: true,
      sex: true,
      photoUrl: true,
      parentPhone: true,
      parentSmsConsent: true,
      info: true,
      user: { select: { name: true, image: true } },
    },
    orderBy: { user: { name: "asc" } },
  });
  // Alphabetical by last name, as on DepEd forms.
  return rows
    .map((r) => ({
      ...r,
      formal: recordName(readInfo(r.info), r.user.name ?? r.studentNumber),
    }))
    .sort((a, b) => a.formal.sortKey.localeCompare(b.formal.sortKey));
}

export const advisoryRouter = createTRPCRouter({
  /** The principal who signs the school forms (set by the school admin). */
  signatory: teacherProcedure.query(async ({ ctx }) => {
    const id = ctx.session.user.schoolId;
    const s = id
      ? await ctx.db.school.findUnique({
          where: { id },
          select: { principalName: true, principalTitle: true },
        })
      : null;
    return {
      name: s?.principalName?.toUpperCase() ?? "",
      title: s?.principalTitle ?? "",
    };
  }),

  /** Teachers fix the principal's name or position right on the form. */
  setSignatory: teacherProcedure
    .input(
      z.object({
        name: z.string().trim().max(120),
        title: z.string().trim().max(80),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const id = ctx.session.user.schoolId;
      if (!id) return { ok: false };
      await ctx.db.school.update({
        where: { id },
        data: {
          principalName: input.name || null,
          principalTitle: input.title || null,
        },
      });
      return { ok: true };
    }),

  /** Teachers fill the school's Region, Division or School ID on a form. */
  setSchoolInfo: teacherProcedure
    .input(
      z.object({
        field: z.enum(["region", "division", "depedId", "district", "address"]),
        value: z.string().trim().max(120),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const id = ctx.session.user.schoolId;
      if (!id) return { ok: false };
      await ctx.db.school.update({
        where: { id },
        data: { [input.field]: input.value || null },
      });
      return { ok: true };
    }),

  /** A learner's anecdotal record (adviser only). */
  anecdotes: teacherProcedure
    .input(z.object({ studentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const l = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: {
          id: true,
          studentNumber: true,
          sex: true,
          info: true,
          user: { select: { name: true } },
        },
      });
      if (!l)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      const [school, adviser, entries] = await Promise.all([
        ctx.db.school.findUnique({
          where: { id: room.schoolId },
          select: { name: true, depedId: true, address: true },
        }),
        ctx.db.user.findUnique({
          where: { id: ctx.session.user.id },
          select: { name: true, title: true },
        }),
        ctx.db.anecdotalRecord.findMany({
          where: { studentId: l.id },
          orderBy: { date: "asc" },
        }),
      ]);
      return {
        room,
        school,
        adviser: [adviser?.title, adviser?.name].filter(Boolean).join(" "),
        learner: {
          id: l.id,
          lrn: l.studentNumber,
          sex: l.sex,
          name: recordName(readInfo(l.info), l.user.name ?? l.studentNumber)
            .name,
        },
        entries,
      };
    }),

  /** Adds an entry to a learner's anecdotal record. */
  addAnecdote: teacherProcedure
    .input(
      z.object({
        studentId: z.string(),
        date: z.coerce.date(),
        place: z.string().trim().max(120).default(""),
        incident: z.string().trim().min(1, "Write what happened.").max(3000),
        interpretation: z.string().trim().max(2000).default(""),
        actionTaken: z.string().trim().max(2000).default(""),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const l = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: { id: true },
      });
      if (!l)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      await ctx.db.anecdotalRecord.create({
        data: { ...input, recordedById: ctx.session.user.id },
      });
      return { ok: true };
    }),

  /** Removes an anecdotal entry. */
  deleteAnecdote: teacherProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      await ctx.db.anecdotalRecord.deleteMany({
        where: { id: input.id, student: { sectionId: room.id } },
      });
      return { ok: true };
    }),

  /** Advisees with how many anecdotal entries each has. */
  anecdoteCounts: teacherProcedure.query(async ({ ctx }) => {
    const room = await myHomeroom(ctx.db, ctx.session.user.id);
    const learners = await learnersOf(ctx.db, room.id);
    const counts = await ctx.db.anecdotalRecord.groupBy({
      by: ["studentId"],
      where: { studentId: { in: learners.map((l) => l.id) } },
      _count: { _all: true },
    });
    const n = new Map(counts.map((c) => [c.studentId, c._count._all]));
    return {
      room,
      learners: learners.map((l) => ({
        id: l.id,
        name: l.formal.name,
        sex: l.sex,
        count: n.get(l.id) ?? 0,
      })),
    };
  }),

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
              adviserId: true,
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
        where: {
          id: input.homeroomId,
          schoolId: ctx.session.user.schoolId ?? "",
        },
        select: { id: true, adviserId: true },
      });
      if (!room)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Section not found.",
        });
      if (room.adviserId && room.adviserId !== ctx.session.user.id) {
        throw new TRPCError({
          code: "CONFLICT",
          message:
            "Another teacher is already the adviser of this section. Ask the school admin to change it.",
        });
      }
      await ctx.db.$transaction([
        ctx.db.homeroom.updateMany({
          where: { adviserId: ctx.session.user.id, id: { not: room.id } },
          data: { adviserId: null },
        }),
        ctx.db.homeroom.update({
          where: { id: room.id },
          data: { adviserId: ctx.session.user.id },
        }),
      ]);
      return { ok: true };
    }),

  /** One day's list: every learner with their mark (null = not scanned yet). */
  day: teacherProcedure
    .input(z.object({ date: ymd }))
    .query(async ({ ctx, input }) => {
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
          parentPhone: l.parentPhone,
          parentConsent: l.parentSmsConsent,
          photo: l.photoUrl ?? l.user.image,
          status: byStudent.get(l.id)?.status ?? null,
          scannedAt: byStudent.get(l.id)?.scannedAt ?? null,
        })),
      };
    }),

  /** A scanned QR: marks the learner present (or late) for the day. */
  scan: teacherProcedure
    .input(
      z.object({
        code: z.string().max(200),
        date: ymd,
        late: z.boolean().default(false),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const studentId = readStudentQr(input.code);
      if (!studentId) {
        return {
          ok: false as const,
          message: "Not a Momo QR. Ask the learner to open My QR in Momo.",
        };
      }
      const learner = await ctx.db.studentProfile.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          sectionId: true,
          studentNumber: true,
          user: { select: { name: true } },
        },
      });
      const name =
        learner?.user.name ?? learner?.studentNumber ?? "This learner";
      if (learner?.sectionId !== room.id) {
        return {
          ok: false as const,
          message: `${name} is not in ${room.name}.`,
        };
      }
      const date = dateOf(input.date);
      const before = await ctx.db.dailyAttendance.findUnique({
        where: { studentId_date: { studentId, date } },
        select: { status: true },
      });
      const status = input.late ? "TARDY" : "PRESENT";
      await ctx.db.dailyAttendance.upsert({
        where: { studentId_date: { studentId, date } },
        create: {
          homeroomId: room.id,
          studentId,
          date,
          status,
          scannedAt: new Date(),
          markedById: ctx.session.user.id,
        },
        update: {
          status,
          scannedAt: new Date(),
          markedById: ctx.session.user.id,
        },
      });
      // Text the parent from the adviser's phone (today's scans only, once).
      if (input.date === manilaDate().toISOString().slice(0, 10)) {
        const db = ctx.db;
        const adviser = ctx.session.user.id;
        after(() => textParents(db, adviser, "arrival", [studentId], date));
      }
      return {
        ok: true as const,
        studentId,
        name,
        status,
        again: before?.status === status,
      };
    }),

  /** Marks one learner by hand. */
  mark: teacherProcedure
    .input(
      z.object({
        studentId: z.string(),
        date: ymd,
        status: z.enum(statuses).nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const learner = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: { id: true },
      });
      if (!learner)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      const date = dateOf(input.date);
      if (input.status === null) {
        await ctx.db.dailyAttendance.deleteMany({
          where: { studentId: input.studentId, date },
        });
      } else {
        await ctx.db.dailyAttendance.upsert({
          where: { studentId_date: { studentId: input.studentId, date } },
          create: {
            homeroomId: room.id,
            studentId: input.studentId,
            date,
            status: input.status,
            markedById: ctx.session.user.id,
          },
          update: { status: input.status, markedById: ctx.session.user.id },
        });
      }
      return { ok: true };
    }),

  /** Ends the day: every learner not scanned or marked is absent. */
  finishDay: teacherProcedure
    .input(z.object({ date: ymd }))
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const date = dateOf(input.date);
      const learners = await learnersOf(ctx.db, room.id);
      const marked = new Set(
        (
          await ctx.db.dailyAttendance.findMany({
            where: { homeroomId: room.id, date },
            select: { studentId: true },
          })
        ).map((m) => m.studentId),
      );
      const newlyAbsent = learners
        .filter((l) => !marked.has(l.id))
        .map((l) => l.id);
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
      if (input.date === manilaDate().toISOString().slice(0, 10)) {
        const db = ctx.db;
        const adviser = ctx.session.user.id;
        after(() => textParents(db, adviser, "absent", newlyAbsent, date));
      }
      return { absent: result.count };
    }),

  /** A parent's mobile number and whether they agreed to attendance texts. */
  setParent: teacherProcedure
    .input(
      z.object({
        studentId: z.string(),
        phone: z.string().max(30),
        consent: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const phone = input.phone.trim() ? phMobile(input.phone) : null;
      if (input.phone.trim() && !phone) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Use a Philippine mobile number, e.g. 0917 123 4567.",
        });
      }
      const updated = await ctx.db.studentProfile.updateMany({
        where: { id: input.studentId, sectionId: room.id },
        data: {
          parentPhone: phone,
          parentSmsConsent: phone ? input.consent : false,
        },
      });
      if (!updated.count)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      return { phone };
    }),

  /** The adviser's texting phone (never returns the password). */
  gateway: teacherProcedure.query(async ({ ctx }) => {
    const gw = await ctx.db.smsGateway.findUnique({
      where: { userId: ctx.session.user.id },
      select: {
        login: true,
        sendArrival: true,
        sendAbsent: true,
        updatedAt: true,
      },
    });
    return gw;
  }),

  /** Saves the username and password from SMS Gateway for Android. */
  saveGateway: teacherProcedure
    .input(
      z.object({
        login: z.string().trim().min(1).max(100),
        password: z.string().max(200).optional(),
        sendArrival: z.boolean(),
        sendAbsent: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.smsGateway.findUnique({
        where: { userId: ctx.session.user.id },
        select: { id: true },
      });
      if (!existing && !input.password) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Enter the password shown in the app.",
        });
      }
      const data = {
        login: input.login,
        sendArrival: input.sendArrival,
        sendAbsent: input.sendAbsent,
        ...(input.password ? { secret: sealSecret(input.password) } : {}),
      };
      await ctx.db.smsGateway.upsert({
        where: { userId: ctx.session.user.id },
        create: {
          userId: ctx.session.user.id,
          login: input.login,
          secret: sealSecret(input.password!),
          sendArrival: input.sendArrival,
          sendAbsent: input.sendAbsent,
        },
        update: data,
      });
      return { ok: true };
    }),

  /** Stops texting and forgets the phone's password. */
  removeGateway: teacherProcedure.mutation(async ({ ctx }) => {
    await ctx.db.smsGateway.deleteMany({
      where: { userId: ctx.session.user.id },
    });
    return { ok: true };
  }),

  /** Sends a test text through the adviser's phone. */
  testGateway: teacherProcedure
    .input(z.object({ phone: z.string().max(30) }))
    .mutation(async ({ ctx, input }) => {
      const phone = phMobile(input.phone);
      if (!phone)
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Use a Philippine mobile number, e.g. 0917 123 4567.",
        });
      const gw = await ctx.db.smsGateway.findUnique({
        where: { userId: ctx.session.user.id },
      });
      if (!gw)
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Save your phone's username and password first.",
        });
      try {
        await sendThroughPhone(
          gw,
          phone,
          "Momo Smart: this is a test. Attendance texts to parents are working.",
        );
      } catch (error) {
        throw new TRPCError({
          code: "BAD_GATEWAY",
          message: error instanceof Error ? error.message : "Not sent.",
        });
      }
      return { ok: true };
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
      if (!updated.count)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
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
        ctx.db.school.findUnique({
          where: { id: room.schoolId },
          select: { name: true, depedId: true, address: true },
        }),
        learnersOf(ctx.db, room.id),
        ctx.db.dailyAttendance.findMany({
          where: { homeroomId: room.id, date: { gte: from, lt: to } },
          select: { studentId: true, date: true, status: true },
        }),
        ctx.db.user.findUnique({
          where: { id: ctx.session.user.id },
          select: { name: true, title: true },
        }),
      ]);
      // Weekdays of the month; a day "had class" if any attendance was taken.
      const weekdays: string[] = [];
      for (
        let d = new Date(from);
        d < to;
        d = new Date(d.getTime() + 86_400_000)
      ) {
        const dow = d.getUTCDay();
        if (dow !== 0 && dow !== 6) weekdays.push(d.toISOString().slice(0, 10));
      }
      const schoolDays = [
        ...new Set(marks.map((x) => x.date.toISOString().slice(0, 10))),
      ].sort();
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
          name: l.formal.name,
          lrn: l.studentNumber,
          sex: l.sex,
          days: byStudent.get(l.id) ?? {},
        })),
      };
    }),

  /** One learner's attendance for the school year: totals, by month, absences. */
  learnerReport: teacherProcedure
    .input(z.object({ studentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const learner = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: {
          id: true,
          studentNumber: true,
          sex: true,
          parentPhone: true,
          user: { select: { name: true } },
        },
      });
      if (!learner)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      // School year: June to May.
      const today = manilaDate();
      const y =
        today.getUTCMonth() >= 5
          ? today.getUTCFullYear()
          : today.getUTCFullYear() - 1;
      const from = new Date(Date.UTC(y, 5, 1));
      const to = new Date(Date.UTC(y + 1, 5, 1));
      const [marks, schoolDays] = await Promise.all([
        ctx.db.dailyAttendance.findMany({
          where: { studentId: learner.id, date: { gte: from, lt: to } },
          orderBy: { date: "asc" },
          select: { date: true, status: true, scannedAt: true },
        }),
        ctx.db.dailyAttendance.findMany({
          where: { homeroomId: room.id, date: { gte: from, lt: to } },
          distinct: ["date"],
          select: { date: true },
        }),
      ]);
      const months = new Map<
        string,
        {
          days: number;
          PRESENT: number;
          TARDY: number;
          ABSENT: number;
          EXCUSED: number;
        }
      >();
      for (const d of schoolDays) {
        const k = d.date.toISOString().slice(0, 7);
        const m = months.get(k) ?? {
          days: 0,
          PRESENT: 0,
          TARDY: 0,
          ABSENT: 0,
          EXCUSED: 0,
        };
        m.days++;
        months.set(k, m);
      }
      for (const x of marks) {
        const m = months.get(x.date.toISOString().slice(0, 7));
        if (m) m[x.status as "PRESENT" | "TARDY" | "ABSENT" | "EXCUSED"]++;
      }
      return {
        room,
        learner: {
          id: learner.id,
          name: learner.user.name ?? learner.studentNumber,
          lrn: learner.studentNumber,
          sex: learner.sex,
        },
        schoolYear: `${y}–${y + 1}`,
        months: [...months.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, m]) => ({ month, ...m })),
        notPresent: marks
          .filter((x) => x.status !== "PRESENT")
          .map((x) => ({
            date: x.date.toISOString().slice(0, 10),
            status: x.status,
            at: x.scannedAt,
          })),
      };
    }),

  /**
   * Summary sheet of the advisory section: every learner's grade in every
   * subject, per term and final, from their report cards.
   */
  summarySheet: teacherProcedure.query(async ({ ctx }) => {
    const room = await myHomeroom(ctx.db, ctx.session.user.id);
    const learners = await learnersOf(ctx.db, room.id);
    const cards: Array<{
      l: (typeof learners)[number];
      card: Awaited<ReturnType<typeof buildReportCard>> | null;
    }> = [];
    for (let i = 0; i < learners.length; i += 5) {
      cards.push(
        ...(await Promise.all(
          learners.slice(i, i + 5).map(async (l) => ({
            l,
            card: await buildReportCard(ctx.db, l.id).catch(() => null),
          })),
        )),
      );
    }
    // Every subject in report-card order (Junior High: all learning areas,
    // even ones with no grades in Momo yet).
    const columns: Array<{ key: string; name: string }> =
      room.gradeLevel <= 10
        ? LEARNING_AREAS.map((a) => ({ key: a.id, name: a.name }))
        : [];
    for (const { card } of cards)
      for (const r of card?.rows ?? [])
        if (!columns.some((c) => c.key === r.key))
          columns.push({ key: r.key, name: r.name });
    const short = (key: string, name: string) =>
      ({
        FIL: "FIL",
        ENG: "ENG",
        MATH: "MATH",
        SCI: "SCI",
        AP: "AP",
        ESP: "VE",
        TLE: "TLE",
        MAPEH: "MAPEH",
      })[key] ??
      name
        .replace(/\(.*?\)/g, "")
        .trim()
        .slice(0, 14);
    const [school, adviser, term] = await Promise.all([
      ctx.db.school.findUnique({
        where: { id: room.schoolId },
        select: { name: true, depedId: true, region: true, division: true },
      }),
      ctx.db.user.findUnique({
        where: { id: ctx.session.user.id },
        select: { name: true },
      }),
      ctx.db.term.findFirst({
        where: { isCurrent: true },
        select: { schoolYear: true },
      }),
    ]);
    return {
      room,
      school,
      adviser: (adviser?.name ?? "").toUpperCase(),
      /** Each subject's teacher, from the learners' classes. */
      teachers: Object.fromEntries(
        columns.map((c) => {
          for (const { card } of cards) {
            const line = card?.rows.find((r) => r.key === c.key)?.classes[0];
            if (line) return [c.key, line.split(" — ").slice(1).join(" — ")];
          }
          return [c.key, ""];
        }),
      ),
      schoolYear: term?.schoolYear ?? "",
      columns: columns.map((c) => ({
        key: c.key,
        name: c.name,
        short: short(c.key, c.name),
      })),
      learners: cards.map(({ l, card }) => ({
        id: l.id,
        name: l.formal.name,
        lrn: l.studentNumber,
        sex: l.sex,
        subjects: Object.fromEntries(
          (card?.rows ?? []).map((r) => [
            r.key,
            { terms: r.terms, final: r.final, singleTerm: r.singleTerm },
          ]),
        ),
      })),
    };
  }),

  /**
   * Year-end results of the advisory section from each learner's report card
   * (DO 015, s. 2026): final grades, general average, failed learning areas,
   * the promotion action, the Academic Excellence Award (GA ≥ 90 and no FG
   * below 80) and Excellence in a Learning Area (FG ≥ 90 and the highest in
   * the section; ties all count).
   */
  yearEnd: teacherProcedure.query(async ({ ctx }) => {
    const room = await myHomeroom(ctx.db, ctx.session.user.id);
    const [learners, school, adviser] = await Promise.all([
      learnersOf(ctx.db, room.id),
      ctx.db.school.findUnique({
        where: { id: room.schoolId },
        select: {
          name: true,
          depedId: true,
          region: true,
          division: true,
          district: true,
        },
      }),
      ctx.db.user.findUnique({
        where: { id: ctx.session.user.id },
        select: { name: true, title: true },
      }),
    ]);
    // A few report cards at a time, so the database isn't flooded.
    const cards: Array<{
      l: (typeof learners)[number];
      card: Awaited<ReturnType<typeof buildReportCard>> | null;
    }> = [];
    for (let i = 0; i < learners.length; i += 5) {
      cards.push(
        ...(await Promise.all(
          learners.slice(i, i + 5).map(async (l) => ({
            l,
            card: await buildReportCard(ctx.db, l.id).catch(() => null),
          })),
        )),
      );
    }
    const rows = cards.map(({ l, card }) => {
      const subjects = (card?.rows ?? [])
        .filter((r) => r.final !== null)
        .map((r) => ({ key: r.key, name: r.name, final: r.final! }));
      const allRows = card?.rows.length ?? 0;
      const finals = subjects.map((x) => x.final);
      const ga = finals.length
        ? Math.round(finals.reduce((a, b) => a + b, 0) / finals.length)
        : null;
      const failed = subjects.filter((x) => x.final < 75);
      const lowest = finals.length ? Math.min(...finals) : null;
      const action =
        ga === null
          ? null
          : failed.length === 0
            ? "Promoted"
            : failed.length <= 2
              ? "Summer Remedial Class"
              : "Retained";
      return {
        id: l.id,
        name: l.formal.name,
        lrn: l.studentNumber,
        remarks: readInfo(l.info).remarks ?? "",
        sex: l.sex,
        subjects,
        counted: subjects.length,
        totalSubjects: allRows,
        ga,
        lowest,
        failed: failed.map((x) => x.name),
        action,
        academicExcellence:
          ga !== null && ga >= 90 && lowest !== null && lowest >= 80,
      };
    });
    // Highest final grade per learning area in the section (≥ 90).
    const areas = new Map<
      string,
      { name: string; top: number; names: string[] }
    >();
    for (const r of rows) {
      for (const x of r.subjects) {
        if (x.final < 90) continue;
        const a = areas.get(x.key);
        if (!a || x.final > a.top)
          areas.set(x.key, { name: x.name, top: x.final, names: [r.name] });
        else if (x.final === a.top) a.names.push(r.name);
      }
    }
    const byName = (a: { name: string }, b: { name: string }) =>
      a.name.localeCompare(b.name);
    return {
      room,
      school,
      adviser: [adviser?.title, adviser?.name].filter(Boolean).join(" "),
      rows, // already A–Z by last name
      excellence: rows.filter((r) => r.academicExcellence),
      areaAwards: [...areas.values()]
        .map((a) => ({ ...a, names: a.names.sort() }))
        .sort(byName),
    };
  }),

  /**
   * The subject classes an advisee can take this school year, with the ones
   * they're in ticked. Classes for the learner's grade level come first.
   */
  learnerClasses: teacherProcedure
    .input(z.object({ studentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const learner = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: {
          id: true,
          gradeLevel: true,
          enrollments: {
            where: { status: "ACTIVE" },
            select: { sectionId: true },
          },
        },
      });
      if (!learner)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      const term = await ctx.db.term.findFirst({
        where: { isCurrent: true },
        select: { id: true },
      });
      const classes = await ctx.db.section.findMany({
        where: {
          schoolId: room.schoolId,
          ...(term ? { termId: term.id } : {}),
        },
        select: {
          id: true,
          code: true,
          course: { select: { code: true, name: true } },
          teacher: {
            select: { user: { select: { name: true, title: true } } },
          },
        },
      });
      const mine = new Set(learner.enrollments.map((e) => e.sectionId));
      const gradeOf = (code: string) =>
        Number(/(\d{1,2})/.exec(code)?.[1] ?? 0);
      return {
        gradeLevel: learner.gradeLevel,
        classes: classes
          .map((c) => ({
            id: c.id,
            subject: c.course.name,
            section: c.code,
            grade: gradeOf(c.course.code),
            teacher: [c.teacher.user.title, c.teacher.user.name]
              .filter(Boolean)
              .join(" "),
            enrolled: mine.has(c.id),
          }))
          .sort(
            (a, b) =>
              Number(b.grade === learner.gradeLevel) -
                Number(a.grade === learner.gradeLevel) ||
              a.grade - b.grade ||
              a.subject.localeCompare(b.subject) ||
              a.section.localeCompare(b.section),
          ),
      };
    }),

  /** Puts an advisee in a subject class, or takes them out (kept as dropped). */
  setLearnerClass: teacherProcedure
    .input(
      z.object({
        studentId: z.string(),
        sectionId: z.string(),
        enrolled: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const [learner, cls] = await Promise.all([
        ctx.db.studentProfile.findFirst({
          where: { id: input.studentId, sectionId: room.id },
          select: { id: true },
        }),
        ctx.db.section.findFirst({
          where: { id: input.sectionId, schoolId: room.schoolId },
          select: { id: true },
        }),
      ]);
      if (!learner || !cls)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner or class not found.",
        });
      if (input.enrolled) {
        await ctx.db.enrollment.upsert({
          where: {
            sectionId_studentId: { sectionId: cls.id, studentId: learner.id },
          },
          create: { sectionId: cls.id, studentId: learner.id },
          update: { status: "ACTIVE", droppedAt: null },
        });
      } else {
        await ctx.db.enrollment.updateMany({
          where: { sectionId: cls.id, studentId: learner.id, status: "ACTIVE" },
          data: { status: "DROPPED", droppedAt: new Date() },
        });
      }
      return { ok: true };
    }),

  /** An advisee's SF1/SF10 details. */
  learnerInfo: teacherProcedure
    .input(z.object({ studentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const l = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: { info: true },
      });
      if (!l)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      return readInfo(l.info);
    }),

  /** Saves one SF1 box of an advisee (typed right on the SF1 form). */
  setLearnerField: teacherProcedure
    .input(
      z.object({
        studentId: z.string(),
        field: learnerInfo.keyof(),
        value: z.string().trim().max(300),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const l = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: { info: true },
      });
      if (!l)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      const info: Record<string, string> = { ...readInfo(l.info) };
      if (input.value) info[input.field] = input.value;
      else delete info[input.field];
      const parsed = learnerInfo.safeParse(info);
      if (!parsed.success)
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "That is too long.",
        });
      await ctx.db.studentProfile.update({
        where: { id: input.studentId },
        data: { info: parsed.data },
      });
      return { ok: true };
    }),

  /** Saves an advisee's SF1/SF10 details. */
  saveLearnerInfo: teacherProcedure
    .input(z.object({ studentId: z.string(), info: learnerInfo }))
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(input.info)) {
        const t = (v ?? "").trim();
        if (t) clean[k] = t;
      }
      const updated = await ctx.db.studentProfile.updateMany({
        where: { id: input.studentId, sectionId: room.id },
        data: { info: clean },
      });
      if (!updated.count)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      return { ok: true };
    }),

  /** School Form 1 (School Register) of the advisory section. */
  sf1: teacherProcedure.query(async ({ ctx }) => {
    const room = await myHomeroom(ctx.db, ctx.session.user.id);
    const [school, learners, adviser, term] = await Promise.all([
      ctx.db.school.findUnique({
        where: { id: room.schoolId },
        select: {
          name: true,
          depedId: true,
          region: true,
          division: true,
          district: true,
        },
      }),
      ctx.db.studentProfile.findMany({
        where: { sectionId: room.id, user: { isActive: true } },
        orderBy: { user: { name: "asc" } },
        select: {
          id: true,
          studentNumber: true,
          sex: true,
          info: true,
          user: { select: { name: true } },
        },
      }),
      ctx.db.user.findUnique({
        where: { id: ctx.session.user.id },
        select: { name: true, title: true },
      }),
      ctx.db.term.findFirst({
        where: { isCurrent: true },
        select: { schoolYear: true },
      }),
    ]);
    return {
      room,
      school,
      schoolYear: term?.schoolYear ?? null,
      adviser: [adviser?.title, adviser?.name].filter(Boolean).join(" "),
      learners: learners
        .map((l) => {
          const f = recordName(
            readInfo(l.info),
            l.user.name ?? l.studentNumber,
          );
          return {
            id: l.id,
            lrn: l.studentNumber,
            name: f.name,
            key: f.sortKey,
            sex: l.sex,
            info: readInfo(l.info),
          };
        })
        .sort((a, b) => a.key.localeCompare(b.key)),
    };
  }),

  /** School Form 10 (Learner's Permanent Academic Record) of an advisee. */
  sf10: teacherProcedure
    .input(z.object({ studentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const l = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: {
          id: true,
          studentNumber: true,
          sex: true,
          info: true,
          user: { select: { name: true } },
        },
      });
      if (!l)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      const [school, adviser, card] = await Promise.all([
        ctx.db.school.findUnique({
          where: { id: room.schoolId },
          select: {
            name: true,
            depedId: true,
            region: true,
            division: true,
            district: true,
            address: true,
          },
        }),
        ctx.db.user.findUnique({
          where: { id: ctx.session.user.id },
          select: { name: true, title: true },
        }),
        buildReportCard(ctx.db, l.id).catch(() => null),
      ]);
      return {
        room,
        school,
        adviser: [adviser?.title, adviser?.name].filter(Boolean).join(" "),
        learner: {
          id: l.id,
          lrn: l.studentNumber,
          name: l.user.name ?? l.studentNumber,
          sex: l.sex,
          info: readInfo(l.info),
        },
        card,
      };
    }),

  /** A learner's parent-portal code (made on first ask; "new" replaces it). */
  parentCode: teacherProcedure
    .input(
      z.object({ studentId: z.string(), renew: z.boolean().default(false) }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await myHomeroom(ctx.db, ctx.session.user.id);
      const learner = await ctx.db.studentProfile.findFirst({
        where: { id: input.studentId, sectionId: room.id },
        select: { id: true, parentCode: true },
      });
      if (!learner)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learner not in your section.",
        });
      if (learner.parentCode && !input.renew)
        return { code: learner.parentCode };
      for (let i = 0; i < 5; i++) {
        const code = newParentCode();
        try {
          await ctx.db.studentProfile.update({
            where: { id: learner.id },
            data: { parentCode: code },
          });
          return { code };
        } catch {
          // rare clash with another learner's code: try again
        }
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Please try again.",
      });
    }),

  /** Every learner's attendance QR in the adviser's section, for printing. */
  qrSheet: teacherProcedure.query(async ({ ctx }) => {
    const room = await myHomeroom(ctx.db, ctx.session.user.id);
    const learners = await learnersOf(ctx.db, room.id);
    return {
      room,
      learners: learners.map((l) => ({
        id: l.id,
        name: l.user.name ?? l.studentNumber,
        lrn: l.studentNumber,
        sex: l.sex,
        code: studentQr(l.id),
      })),
    };
  }),

  /** The signed-in student's attendance QR. */
  myQr: studentProcedure.query(async ({ ctx }) => {
    const me = await ctx.db.studentProfile.findUnique({
      where: { id: ctx.studentId },
      select: {
        studentNumber: true,
        user: { select: { name: true } },
        section: { select: { name: true, gradeLevel: true } },
      },
    });
    return {
      code: studentQr(ctx.studentId),
      name: me?.user.name ?? "",
      lrn: me?.studentNumber ?? "",
      section: me?.section
        ? `Grade ${me.section.gradeLevel} – ${me.section.name}`
        : null,
    };
  }),
});
