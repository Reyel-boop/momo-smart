import { randomInt } from "node:crypto";

import { TRPCError } from "@trpc/server";
import { hash } from "bcryptjs";
import { z } from "zod";

import { adminProcedure, createTRPCRouter, schoolOf } from "~/server/api/trpc";
import { forgetAccount } from "~/server/auth/config";
import { createUnitQuizzesForSection } from "~/server/curriculum";
import { homeroom, importRoster, rosterRow } from "~/server/lib/import-roster";
import type { PrismaClient } from "../../../../generated/prisma";

const sectionInput = z.object({
  name: z.string().trim().min(1, "Enter the section name.").max(60),
  gradeLevel: z.number().int().min(1).max(12),
});
const sectionTaken = (section: { name: string; gradeLevel: number }) =>
  new TRPCError({
    code: "CONFLICT",
    message: `Grade ${section.gradeLevel} already has a section named ${section.name}.`,
  });

/**
 * A unique-constraint violation. Checked by its code rather than its class:
 * the client can come from a different copy of the Prisma runtime.
 */
const isUniqueViolation = (
  error: unknown,
): error is { code: "P2002"; meta?: { target?: unknown } } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "P2002";

/** An empty form field means "none". */
const orNull = (value: string | undefined) =>
  value === undefined || value === "" ? null : value;

/** Letters and digits that can't be confused when read aloud or copied. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** A temporary password like "kq7m-x4tp-9wer", shown to the registrar once. */
export function temporaryPassword() {
  const group = () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(
      "",
    );
  return `${group()}-${group()}-${group()}`;
}

const personInput = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("STUDENT"),
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().email(),
    studentNumber: z.string().trim().min(1).max(40),
    gradeLevel: z.number().int().min(1).max(12),
  }),
  z.object({
    role: z.literal("TEACHER"),
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().email(),
    title: z.string().trim().max(20).optional(),
    employeeNumber: z.string().trim().min(1).max(40),
    departmentId: z.string().optional(),
  }),
]);
type PersonInput = z.infer<typeof personInput>;

/** The school year a student in this grade is expected to graduate. */
function graduationYear(gradeLevel: number, now = new Date()) {
  // The school year starts in June; Grade 12 finishes the following year.
  const schoolYearEnd =
    now.getMonth() >= 5 ? now.getFullYear() + 1 : now.getFullYear();
  return schoolYearEnd + (12 - gradeLevel);
}

/** Creates one account in a school with a temporary password; returns the password. */
export async function createPerson(
  db: PrismaClient,
  input: PersonInput,
  schoolId: string,
) {
  const password = temporaryPassword();
  const passwordHash = await hash(password, 10);
  try {
    const user = await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        role: input.role,
        schoolId,
        passwordHash,
        mustChangePassword: true,
        ...(input.role === "TEACHER"
          ? {
              title: orNull(input.title),
              teacherProfile: {
                create: {
                  employeeNumber: input.employeeNumber,
                  departmentId: orNull(input.departmentId),
                },
              },
            }
          : {
              studentProfile: {
                create: {
                  studentNumber: input.studentNumber,
                  gradeLevel: input.gradeLevel,
                  graduationYear: graduationYear(input.gradeLevel),
                },
              },
            }),
      },
      select: { id: true },
    });
    return { userId: user.id, password };
  } catch (error) {
    if (isUniqueViolation(error)) {
      const target = error.meta?.target;
      const field = Array.isArray(target)
        ? target.join(",")
        : typeof target === "string"
          ? target
          : "";
      throw new TRPCError({
        code: "CONFLICT",
        message: field.includes("email")
          ? `An account with the email ${input.email} already exists.`
          : input.role === "STUDENT"
            ? `Student number ${input.studentNumber} is already used.`
            : `Employee number ${input.employeeNumber} is already used.`,
      });
    }
    throw error;
  }
}

const notInSchool = (what: string) =>
  new TRPCError({
    code: "NOT_FOUND",
    message: `${what} isn't in this school.`,
  });

/** A person of this school (never the owner, unless it's the owner asking). */
async function personOf(
  db: PrismaClient,
  schoolId: string,
  userId: string,
  actor: { isOwner: boolean },
) {
  const person = await db.user.findFirst({
    where: { id: userId, schoolId },
    select: { id: true, isOwner: true },
  });
  if (!person || (person.isOwner && !actor.isOwner)) {
    throw notInSchool("That person");
  }
  return person;
}

async function classOf(db: PrismaClient, schoolId: string, sectionId: string) {
  const section = await db.section.findFirst({
    where: { id: sectionId, schoolId },
    select: { id: true },
  });
  if (!section) throw notInSchool("That class");
  return section;
}

async function homeroomOf(db: PrismaClient, schoolId: string, id: string) {
  const room = await db.homeroom.findFirst({
    where: { id, schoolId },
    select: { id: true, name: true },
  });
  if (!room) throw notInSchool("That section");
  return room;
}

/** Students' profile ids that all belong to this school. */
async function assertStudentsOf(
  db: PrismaClient,
  schoolId: string,
  studentIds: string[],
) {
  const count = await db.studentProfile.count({
    where: { id: { in: studentIds }, user: { schoolId } },
  });
  if (count !== new Set(studentIds).size) throw notInSchool("A student");
}

export const adminRouter = createTRPCRouter({
  /** The school's grade encoding schedule (Terms 1–3). */
  /** Who signs the school forms. */
  principal: adminProcedure.query(({ ctx }) =>
    ctx.db.school.findUniqueOrThrow({
      where: { id: schoolOf(ctx.session.user) },
      select: { principalName: true, principalTitle: true },
    }),
  ),

  setPrincipal: adminProcedure
    .input(
      z.object({
        name: z.string().trim().max(120),
        title: z.string().trim().max(80),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.school.update({
        where: { id: schoolOf(ctx.session.user) },
        data: {
          principalName: input.name || null,
          principalTitle: input.title || null,
        },
      });
      return { ok: true };
    }),

  encodingWindows: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.encodingWindow.findMany({
      where: { schoolId: schoolOf(ctx.session.user) },
      orderBy: { term: "asc" },
    });
    return rows.map((r) => ({
      term: r.term,
      opensAt: r.opensAt,
      closesAt: r.closesAt,
    }));
  }),

  /** Opens grade encoding for a term between two dates. */
  setEncodingWindow: adminProcedure
    .input(
      z.object({
        term: z.number().int().min(1).max(3),
        opensAt: z.coerce.date(),
        closesAt: z.coerce.date(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.closesAt <= input.opensAt)
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "The closing date must be after the opening date.",
        });
      const schoolId = schoolOf(ctx.session.user);
      await ctx.db.encodingWindow.upsert({
        where: { schoolId_term: { schoolId, term: input.term } },
        create: { schoolId, ...input },
        update: { opensAt: input.opensAt, closesAt: input.closesAt },
      });
      return { ok: true };
    }),

  /** Removes a term's schedule. */
  clearEncodingWindow: adminProcedure
    .input(z.object({ term: z.number().int().min(1).max(3) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.encodingWindow.deleteMany({
        where: { schoolId: schoolOf(ctx.session.user), term: input.term },
      });
      return { ok: true };
    }),

  /** The admin's school: name, DepEd ID and the sign-up code. */
  school: adminProcedure.query(({ ctx }) =>
    ctx.db.school.findUniqueOrThrow({
      where: { id: schoolOf(ctx.session.user) },
      select: {
        id: true,
        name: true,
        depedId: true,
        address: true,
        joinCode: true,
      },
    }),
  ),

  /** Counts for the admin home page. */
  overview: adminProcedure.query(async ({ ctx }) => {
    const schoolId = schoolOf(ctx.session.user);
    const [
      teachers,
      students,
      classes,
      courses,
      term,
      pendingFirstLogin,
      deletionRequests,
      enrollments,
    ] = await Promise.all([
      ctx.db.user.count({
        where: { schoolId, role: "TEACHER", isActive: true },
      }),
      ctx.db.user.count({
        where: { schoolId, role: "STUDENT", isActive: true },
      }),
      ctx.db.section.count({
        where: { schoolId, term: { isCurrent: true } },
      }),
      ctx.db.course.count(),
      ctx.db.term.findFirst({
        where: { isCurrent: true },
        select: { id: true, name: true, startDate: true, endDate: true },
      }),
      ctx.db.user.count({
        where: { schoolId, mustChangePassword: true, isActive: true },
      }),
      ctx.db.user.count({
        where: { schoolId, deletionRequestedAt: { not: null } },
      }),
      // Students enrolled in this term's classes (the last setup step).
      ctx.db.enrollment.count({
        where: {
          status: "ACTIVE",
          section: { schoolId, term: { isCurrent: true } },
        },
      }),
    ]);
    return {
      enrollments,
      teachers,
      students,
      classes,
      courses,
      term,
      pendingFirstLogin,
      deletionRequests,
    };
  }),

  /** Teachers or students, optionally filtered by name, email or number. */
  people: adminProcedure
    .input(
      z.object({
        role: z.enum(["TEACHER", "STUDENT"]),
        query: z.string().trim().max(80).optional(),
        /** A section (homeroom) id, or "none" for students in no section. */
        section: z.string().trim().max(80).optional(),
      }),
    )
    .query(({ ctx, input }) => {
      const q = input.query;
      return ctx.db.user.findMany({
        where: {
          schoolId: schoolOf(ctx.session.user),
          role: input.role,
          ...(input.role === "STUDENT" && input.section
            ? {
                studentProfile: {
                  sectionId: input.section === "none" ? null : input.section,
                },
              }
            : {}),
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { email: { contains: q, mode: "insensitive" } },
                  {
                    studentProfile: {
                      studentNumber: { contains: q, mode: "insensitive" },
                    },
                  },
                  {
                    teacherProfile: {
                      employeeNumber: { contains: q, mode: "insensitive" },
                    },
                  },
                ],
              }
            : {}),
        },
        orderBy: [{ isActive: "desc" }, { name: "asc" }],
        take: 500,
        select: {
          id: true,
          name: true,
          title: true,
          email: true,
          isActive: true,
          mustChangePassword: true,
          deletionRequestedAt: true,
          lastLoginAt: true,
          studentProfile: {
            select: {
              id: true,
              studentNumber: true,
              gradeLevel: true,
              _count: {
                select: { enrollments: { where: { status: "ACTIVE" } } },
              },
              section: { select: { id: true, name: true, gradeLevel: true } },
            },
          },
          teacherProfile: {
            select: {
              id: true,
              employeeNumber: true,
              department: { select: { id: true, name: true } },
              _count: { select: { sections: true } },
            },
          },
        },
      });
    }),

  /** Adds one teacher or student; the result carries the temporary password. */
  addPerson: adminProcedure
    .input(personInput)
    .mutation(({ ctx, input }) =>
      createPerson(ctx.db, input, schoolOf(ctx.session.user)),
    ),

  /**
   * Adds many students at once (from a CSV). Each row succeeds or fails on
   * its own; the results carry the temporary passwords to hand out.
   */
  importStudents: adminProcedure
    .input(
      z.object({
        rows: z
          .array(
            z.object({
              name: z.string(),
              email: z.string(),
              studentNumber: z.string(),
              gradeLevel: z.number().int(),
              /** Optional class to enroll the student in. */
              sectionId: z.string().optional(),
            }),
          )
          .min(1)
          .max(200),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const schoolId = schoolOf(ctx.session.user);
      const results: Array<
        | {
            line: number;
            ok: true;
            name: string;
            email: string;
            password: string;
          }
        | { line: number; ok: false; name: string; error: string }
      > = [];
      for (const [index, row] of input.rows.entries()) {
        const parsed = personInput.safeParse({ ...row, role: "STUDENT" });
        if (!parsed.success) {
          results.push({
            line: index + 1,
            ok: false,
            name: row.name,
            error: parsed.error.issues
              .map((i) => `${i.path.join(".")}: ${i.message}`)
              .join("; "),
          });
          continue;
        }
        try {
          if (row.sectionId) await classOf(ctx.db, schoolId, row.sectionId);
          const created = await createPerson(ctx.db, parsed.data, schoolId);
          if (row.sectionId) {
            const profile = await ctx.db.studentProfile.findUniqueOrThrow({
              where: { userId: created.userId },
              select: { id: true },
            });
            await ctx.db.enrollment.create({
              data: { sectionId: row.sectionId, studentId: profile.id },
            });
          }
          results.push({
            line: index + 1,
            ok: true,
            name: parsed.data.name,
            email: parsed.data.email,
            password: created.password,
          });
        } catch (error) {
          results.push({
            line: index + 1,
            ok: false,
            name: row.name,
            error: error instanceof Error ? error.message : "Not created.",
          });
        }
      }
      return results;
    }),

  /**
   * Adds the students of a School Form 1: new students get an account
   * signing in with their LRN, and everyone is placed in the section. They
   * join courses themselves with a class or course code.
   */
  importRoster: adminProcedure
    .input(z.object({ rows: z.array(rosterRow).min(1).max(200), homeroom }))
    .mutation(({ ctx, input }) =>
      importRoster(
        ctx.db,
        input.rows,
        [],
        input.homeroom,
        schoolOf(ctx.session.user),
      ),
    ),

  /** Every course in the curriculum, with its units and this term's classes. */
  courses: adminProcedure.query(({ ctx }) =>
    ctx.db.course.findMany({
      orderBy: { code: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        department: { select: { name: true } },
        units: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            order: true,
            title: true,
            _count: { select: { lessons: true } },
          },
        },
        sections: {
          where: {
            schoolId: schoolOf(ctx.session.user),
            term: { isCurrent: true },
          },
          orderBy: { code: "asc" },
          select: { id: true, code: true },
        },
      },
    }),
  ),

  /** Sections (homerooms) with how many students are in each. */
  sections: adminProcedure.query(({ ctx }) =>
    ctx.db.homeroom.findMany({
      where: { schoolId: schoolOf(ctx.session.user) },
      orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        gradeLevel: true,
        _count: { select: { students: true } },
      },
    }),
  ),

  createSection: adminProcedure
    .input(sectionInput)
    .mutation(async ({ ctx, input }) => {
      try {
        return await ctx.db.homeroom.create({
          data: { ...input, schoolId: schoolOf(ctx.session.user) },
          select: { id: true },
        });
      } catch (error) {
        if (isUniqueViolation(error)) throw sectionTaken(input);
        throw error;
      }
    }),

  /** Renames a section or moves it to another grade; its students follow. */
  updateSection: adminProcedure
    .input(sectionInput.extend({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await homeroomOf(ctx.db, schoolOf(ctx.session.user), id);
      try {
        await ctx.db.$transaction([
          ctx.db.homeroom.update({ where: { id }, data }),
          ctx.db.studentProfile.updateMany({
            where: { sectionId: id },
            data: { homeroom: data.name },
          }),
        ]);
      } catch (error) {
        if (isUniqueViolation(error)) throw sectionTaken(data);
        throw error;
      }
      return { ok: true };
    }),

  /** Deletes a section. Its students stay, with no section. */
  deleteSection: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await homeroomOf(ctx.db, schoolOf(ctx.session.user), input.id);
      await ctx.db.$transaction([
        ctx.db.studentProfile.updateMany({
          where: { sectionId: input.id },
          data: { sectionId: null, homeroom: null },
        }),
        ctx.db.homeroom.delete({ where: { id: input.id } }),
      ]);
      return { ok: true };
    }),

  /** Sets a teacher's department (subject area), or none. */
  setTeacherDepartment: adminProcedure
    .input(
      z.object({ userId: z.string(), departmentId: z.string().nullable() }),
    )
    .mutation(async ({ ctx, input }) => {
      await personOf(
        ctx.db,
        schoolOf(ctx.session.user),
        input.userId,
        ctx.session.user,
      );
      if (input.departmentId) {
        const exists = await ctx.db.department.findUnique({
          where: { id: input.departmentId },
          select: { id: true },
        });
        if (!exists) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "That department no longer exists.",
          });
        }
      }
      await ctx.db.teacherProfile.update({
        where: { userId: input.userId },
        data: { departmentId: input.departmentId },
      });
      return { ok: true };
    }),

  /** Puts a student in a section, or in none. */
  setStudentSection: adminProcedure
    .input(z.object({ userId: z.string(), sectionId: z.string().nullable() }))
    .mutation(async ({ ctx, input }) => {
      const schoolId = schoolOf(ctx.session.user);
      await personOf(ctx.db, schoolId, input.userId, ctx.session.user);
      const room = input.sectionId
        ? await homeroomOf(ctx.db, schoolId, input.sectionId)
        : null;
      await ctx.db.studentProfile.update({
        where: { userId: input.userId },
        data: { sectionId: room?.id ?? null, homeroom: room?.name ?? null },
      });
      return { ok: true };
    }),

  /** Issues a new temporary password, to be changed at next sign-in. */
  resetPassword: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.session.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Change your own password in Settings.",
        });
      }
      await personOf(
        ctx.db,
        schoolOf(ctx.session.user),
        input.userId,
        ctx.session.user,
      );
      const password = temporaryPassword();
      await ctx.db.user.update({
        where: { id: input.userId },
        data: {
          passwordHash: await hash(password, 10),
          mustChangePassword: true,
        },
      });
      forgetAccount(input.userId);
      return { password };
    }),

  /** Turns an account off (it can't sign in) or back on. */
  setActive: adminProcedure
    .input(z.object({ userId: z.string(), active: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.session.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You can't turn off your own account.",
        });
      }
      await personOf(
        ctx.db,
        schoolOf(ctx.session.user),
        input.userId,
        ctx.session.user,
      );
      await ctx.db.user.update({
        where: { id: input.userId },
        data: { isActive: input.active },
      });
      forgetAccount(input.userId);
      return { ok: true };
    }),

  /**
   * Deletes an account that asked to be deleted, with all its data. A
   * teacher's classes must go to another teacher first.
   */
  deleteAccount: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const schoolId = schoolOf(ctx.session.user);
      await personOf(ctx.db, schoolId, input.userId, ctx.session.user);
      const person = await ctx.db.user.findUniqueOrThrow({
        where: { id: input.userId },
        select: {
          isOwner: true,
          deletionRequestedAt: true,
          teacherProfile: {
            select: { _count: { select: { sections: true } } },
          },
        },
      });
      if (person.isOwner || input.userId === ctx.session.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This account can't be deleted here.",
        });
      }
      if (!person.deletionRequestedAt) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Only accounts that asked to be deleted can be deleted. Turn the account off instead.",
        });
      }
      if (person.teacherProfile?._count.sections) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message:
            "This teacher still has classes. Give them to another teacher first.",
        });
      }
      await ctx.db.user.delete({ where: { id: input.userId } });
      return { ok: true };
    }),

  /** Lists for the forms: departments, courses, active teachers, the term. */
  options: adminProcedure.query(async ({ ctx }) => {
    const [departments, courses, teachers, term] = await Promise.all([
      ctx.db.department.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      ctx.db.course.findMany({
        orderBy: { code: "asc" },
        select: { id: true, code: true, name: true },
      }),
      ctx.db.teacherProfile.findMany({
        where: {
          user: { isActive: true, schoolId: schoolOf(ctx.session.user) },
        },
        orderBy: { user: { name: "asc" } },
        select: { id: true, user: { select: { name: true, title: true } } },
      }),
      ctx.db.term.findFirst({
        where: { isCurrent: true },
        select: { id: true, name: true },
      }),
    ]);
    return { departments, courses, teachers, term };
  }),

  /** This term's classes with their teacher and enrollment. */
  classes: adminProcedure.query(({ ctx }) =>
    ctx.db.section.findMany({
      where: {
        schoolId: schoolOf(ctx.session.user),
        term: { isCurrent: true },
      },
      orderBy: [{ course: { code: "asc" } }, { code: "asc" }],
      select: {
        id: true,
        code: true,
        joinCode: true,
        period: true,
        room: true,
        capacity: true,
        gradingTerm: true,
        course: { select: { id: true, code: true, name: true } },
        teacher: {
          select: { id: true, user: { select: { name: true, title: true } } },
        },
        _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
      },
    }),
  ),

  /** One class with its roster, for enrolling and removing students. */
  classDetail: adminProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      const schoolId = schoolOf(ctx.session.user);
      const section = await ctx.db.section.findFirst({
        where: { id: input.sectionId, schoolId },
        select: {
          id: true,
          code: true,
          joinCode: true,
          period: true,
          room: true,
          capacity: true,
          course: { select: { code: true, name: true } },
          teacher: {
            select: { user: { select: { name: true, title: true } } },
          },
          enrollments: {
            where: { status: "ACTIVE" },
            orderBy: { student: { user: { name: "asc" } } },
            select: {
              student: {
                select: {
                  id: true,
                  studentNumber: true,
                  gradeLevel: true,
                  user: { select: { name: true, email: true } },
                },
              },
            },
          },
        },
      });
      if (!section) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Class not found." });
      }
      const enrolled = new Set(section.enrollments.map((e) => e.student.id));
      const available = await ctx.db.studentProfile.findMany({
        where: { user: { isActive: true, schoolId } },
        orderBy: [{ gradeLevel: "asc" }, { user: { name: "asc" } }],
        select: {
          id: true,
          studentNumber: true,
          gradeLevel: true,
          user: { select: { name: true } },
        },
      });
      return {
        ...section,
        available: available.filter((s) => !enrolled.has(s.id)),
      };
    }),

  /** Changes who teaches a class and which term it covers. */
  updateClass: adminProcedure
    .input(
      z.object({
        sectionId: z.string(),
        teacherId: z.string().optional(),
        gradingTerm: z.number().int().min(1).max(3).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const schoolId = schoolOf(ctx.session.user);
      await classOf(ctx.db, schoolId, input.sectionId);
      if (input.teacherId) {
        const teacher = await ctx.db.teacherProfile.findFirst({
          where: { id: input.teacherId, user: { schoolId } },
          select: { id: true },
        });
        if (!teacher) throw notInSchool("That teacher");
      }
      await ctx.db.section.update({
        where: { id: input.sectionId },
        data: {
          ...(input.teacherId ? { teacherId: input.teacherId } : {}),
          ...(input.gradingTerm !== undefined
            ? { gradingTerm: input.gradingTerm }
            : {}),
        },
      });
      return { ok: true };
    }),

  /** Creates a class this term, with its own copy of the Unit Questions. */
  createClass: adminProcedure
    .input(
      z.object({
        courseId: z.string(),
        teacherId: z.string(),
        code: z.string().trim().min(1).max(20),
        period: z.number().int().min(0).max(12),
        room: z.string().trim().max(40).optional(),
        capacity: z.number().int().min(1).max(200).default(45),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const schoolId = schoolOf(ctx.session.user);
      const teacher = await ctx.db.teacherProfile.findFirst({
        where: { id: input.teacherId, user: { schoolId } },
        select: { id: true },
      });
      if (!teacher) throw notInSchool("That teacher");
      const term = await ctx.db.term.findFirst({
        where: { isCurrent: true },
        select: { id: true },
      });
      if (!term) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "There is no current school term set up.",
        });
      }
      const section = await ctx.db.section.create({
        data: {
          ...input,
          room: orNull(input.room),
          termId: term.id,
          schoolId,
        },
        select: { id: true },
      });
      const quizzes = await createUnitQuizzesForSection(ctx.db, section.id);
      return { sectionId: section.id, quizzes };
    }),

  /** Enrolls several students in a class at once. */
  enroll: adminProcedure
    .input(
      z.object({
        sectionId: z.string(),
        studentIds: z.array(z.string()).min(1).max(200),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const schoolId = schoolOf(ctx.session.user);
      await classOf(ctx.db, schoolId, input.sectionId);
      await assertStudentsOf(ctx.db, schoolId, input.studentIds);
      for (const studentId of input.studentIds) {
        await ctx.db.enrollment.upsert({
          where: {
            sectionId_studentId: { sectionId: input.sectionId, studentId },
          },
          create: { sectionId: input.sectionId, studentId },
          update: { status: "ACTIVE", droppedAt: null },
        });
      }
      return { enrolled: input.studentIds.length };
    }),

  /** Removes a student from a class (their past work is kept). */
  unenroll: adminProcedure
    .input(z.object({ sectionId: z.string(), studentId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await classOf(ctx.db, schoolOf(ctx.session.user), input.sectionId);
      await ctx.db.enrollment.update({
        where: {
          sectionId_studentId: {
            sectionId: input.sectionId,
            studentId: input.studentId,
          },
        },
        data: { status: "DROPPED", droppedAt: new Date() },
      });
      return { ok: true };
    }),
});
