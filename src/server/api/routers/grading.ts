import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { readInfo, recordName } from "~/lib/learner-info";
import { termExamMps } from "~/server/lib/mps";

import { createTRPCRouter, teacherProcedure } from "~/server/api/trpc";
import { EXAM_GRACE_SECONDS, EXAM_WHERE, examIdFor } from "~/server/lib/exam";
import { examKindOf } from "~/lib/exam";
import { finishExamAttempt } from "~/server/api/routers/assessment";
import { letterFor, refreshEnrollmentGrade, round } from "~/server/lib/grading";
import {
  LEARNING_AREAS,
  componentOf,
  learningAreaOf,
  isSingleTerm,
  isMapehPart,
  MAPEH_PARTS,
  type MapehPart,
  subjectLabel,
  termGrade,
  termOf,
  type LearningArea,
  type ScoredItem,
  countsInGrade,
  examPartOf,
  isFrozenSection,
} from "~/server/lib/deped";
import {
  assertStudentAccess,
  assertTeachesSection,
} from "~/server/lib/permissions";
import { autoCheckWaitingSubmissions } from "~/server/lib/unit-activity";
import { GAMES, type GameId } from "~/lib/games/catalog";
import { classRecord } from "~/server/lib/class-record";
import { assertCanEncode, encodingStatus } from "~/server/lib/encoding-window";
import {
  gradedGames,
  loadTyped,
  tleGradesForSection,
} from "~/server/lib/tle-grade";
import type { Prisma, PrismaClient } from "../../../../generated/prisma";

/** Scopes a query to the sections the caller may grade (an admin: their school's). */
const gradableSections = (
  user: { role: string; schoolId: string | null },
  teacherId: string | null,
): Prisma.SectionWhereInput =>
  user.role === "ADMIN"
    ? { schoolId: user.schoolId ?? "" }
    : { teacherId: teacherId ?? "" };

export const gradingRouter = createTRPCRouter({
  /**
   * The Priority Grading Queue. Ungraded submissions across the teacher's
   * sections, ordered so the oldest submitted work surfaces first.
   */
  queue: teacherProcedure
    .input(
      z.object({
        sectionId: z.string().optional(),
        sort: z.enum(["OLDEST", "NEWEST", "DUE_DATE"]).default("OLDEST"),
        /** TODO: still to grade. CHECKED: graded already (released or not). */
        view: z.enum(["TODO", "CHECKED"]).default("TODO"),
        cursor: z.string().nullish(),
        limit: z.number().int().min(1).max(50).default(10),
      }),
    )
    .query(async ({ ctx, input }) => {
      if (input.sectionId) {
        await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      }
      // Hand-ins check themselves; clear any still waiting first.
      await autoCheckWaitingSubmissions(ctx.db, {
        assignment: {
          sectionId: input.sectionId,
          section: gradableSections(ctx.session.user, ctx.teacherId),
        },
      });

      const orderBy: Prisma.SubmissionOrderByWithRelationInput =
        input.sort === "NEWEST"
          ? { submittedAt: "desc" }
          : input.sort === "DUE_DATE"
            ? { assignment: { dueAt: "asc" } }
            : { submittedAt: "asc" };

      const items = await ctx.db.submission.findMany({
        where: {
          ...(input.view === "CHECKED"
            ? { grade: { status: { in: ["COMPLETED", "RELEASED"] } } }
            : {
                status: "SUBMITTED",
                OR: [
                  { grade: null },
                  { grade: { status: { in: ["PENDING", "IN_PROGRESS"] } } },
                ],
              }),
          assignment: {
            sectionId: input.sectionId,
            section: gradableSections(ctx.session.user, ctx.teacherId),
          },
        },
        orderBy,
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        select: {
          id: true,
          status: true,
          timeliness: true,
          submittedAt: true,
          wordCount: true,
          externalUrl: true,
          student: {
            select: {
              id: true,
              studentNumber: true,
              user: { select: { name: true, image: true } },
            },
          },
          assignment: {
            select: {
              id: true,
              title: true,
              type: true,
              format: true,
              pointsPossible: true,
              dueAt: true,
              section: {
                select: {
                  id: true,
                  code: true,
                  period: true,
                  course: { select: { name: true, code: true } },
                },
              },
              rubric: {
                select: {
                  id: true,
                  title: true,
                  type: true,
                  totalPoints: true,
                },
              },
            },
          },
          attachments: {
            select: {
              file: {
                select: {
                  fileName: true,
                  mimeType: true,
                  sizeBytes: true,
                  url: true,
                },
              },
            },
          },
          grade: {
            select: { id: true, status: true, score: true, releasedAt: true },
          },
        },
      });

      let nextCursor: string | null = null;
      if (items.length > input.limit) {
        nextCursor = items.pop()!.id;
      }

      return { items, nextCursor };
    }),

  /** Headline counts for the "Ungraded Queue" stat card. */
  queueSummary: teacherProcedure.query(async ({ ctx }) => {
    const sectionScope = gradableSections(ctx.session.user, ctx.teacherId);
    await autoCheckWaitingSubmissions(ctx.db, {
      assignment: { section: sectionScope },
    });
    const soon = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const [total, dueWithin24h, sections] = await Promise.all([
      ctx.db.submission.count({
        where: {
          status: "SUBMITTED",
          OR: [
            { grade: null },
            { grade: { status: { in: ["PENDING", "IN_PROGRESS"] } } },
          ],
          assignment: { section: sectionScope },
        },
      }),
      ctx.db.submission.count({
        where: {
          status: "SUBMITTED",
          OR: [
            { grade: null },
            { grade: { status: { in: ["PENDING", "IN_PROGRESS"] } } },
          ],
          assignment: { section: sectionScope, dueAt: { lte: soon } },
        },
      }),
      ctx.db.section.count({ where: sectionScope }),
    ]);

    return { total, dueWithin24h, sections };
  }),

  /** Claims a submission so concurrent graders do not double up. */
  startGrading: teacherProcedure
    .input(z.object({ submissionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const submission = await ctx.db.submission.findUnique({
        where: { id: input.submissionId },
        select: { assignment: { select: { sectionId: true } } },
      });
      if (!submission) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Submission not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        submission.assignment.sectionId,
      );

      return ctx.db.grade.upsert({
        where: { submissionId: input.submissionId },
        create: {
          submissionId: input.submissionId,
          status: "IN_PROGRESS",
          graderId: ctx.session.user.id,
        },
        update: { status: "IN_PROGRESS", graderId: ctx.session.user.id },
      });
    }),

  /**
   * Records a grade. Rubric-backed assignments derive the score from the
   * per-criterion points; manual-scale assignments take the score directly.
   * Releasing the grade refreshes the student's running section average.
   */
  gradeSubmission: teacherProcedure
    .input(
      z.object({
        submissionId: z.string(),
        score: z.number().min(0).optional(),
        rubricScores: z
          .array(
            z.object({
              criterionId: z.string(),
              levelId: z.string().optional(),
              points: z.number().min(0),
              comment: z.string().max(2000).optional(),
            }),
          )
          .default([]),
        latePenalty: z.number().min(0).default(0),
        feedback: z.string().max(20_000).optional(),
        release: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const submission = await ctx.db.submission.findUnique({
        where: { id: input.submissionId },
        select: {
          id: true,
          studentId: true,
          assignment: {
            select: {
              sectionId: true,
              pointsPossible: true,
              title: true,
              rubric: {
                select: {
                  type: true,
                  criteria: { select: { id: true, maxPoints: true } },
                },
              },
            },
          },
        },
      });
      if (!submission) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Submission not found.",
        });
      }
      const { assignment } = submission;
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        assignment.sectionId,
      );

      const usesRubric = assignment.rubric?.type === "STANDARD";

      let rawScore: number;
      if (usesRubric && input.rubricScores.length > 0) {
        const allowed = new Map(
          assignment.rubric!.criteria.map((c) => [c.id, c.maxPoints]),
        );
        for (const entry of input.rubricScores) {
          const max = allowed.get(entry.criterionId);
          if (max === undefined) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Rubric score references an unknown criterion.",
            });
          }
          if (entry.points > max) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: `Criterion score exceeds its maximum of ${max}.`,
            });
          }
        }
        rawScore = input.rubricScores.reduce((sum, e) => sum + e.points, 0);
      } else {
        if (input.score === undefined) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "A score is required for manually graded work.",
          });
        }
        rawScore = input.score;
      }

      if (rawScore > assignment.pointsPossible) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Score exceeds the ${assignment.pointsPossible} points possible.`,
        });
      }

      const finalScore = Math.max(0, round(rawScore - input.latePenalty, 2));
      const percent =
        assignment.pointsPossible > 0
          ? (finalScore / assignment.pointsPossible) * 100
          : 0;
      const now = new Date();

      const grade = await ctx.db.$transaction(async (tx) => {
        const saved = await tx.grade.upsert({
          where: { submissionId: input.submissionId },
          create: {
            submissionId: input.submissionId,
            graderId: ctx.session.user.id,
            status: input.release ? "RELEASED" : "COMPLETED",
            score: finalScore,
            latePenalty: input.latePenalty,
            letter: letterFor(percent),
            feedback: input.feedback,
            gradedAt: now,
            releasedAt: input.release ? now : null,
          },
          update: {
            graderId: ctx.session.user.id,
            status: input.release ? "RELEASED" : "COMPLETED",
            score: finalScore,
            latePenalty: input.latePenalty,
            letter: letterFor(percent),
            feedback: input.feedback,
            gradedAt: now,
            releasedAt: input.release ? now : null,
          },
        });

        if (input.rubricScores.length > 0) {
          await tx.rubricScore.deleteMany({ where: { gradeId: saved.id } });
          await tx.rubricScore.createMany({
            data: input.rubricScores.map((entry) => ({
              gradeId: saved.id,
              ...entry,
            })),
          });
        }

        await tx.submission.update({
          where: { id: input.submissionId },
          data: { status: "GRADED" },
        });

        return saved;
      });

      if (input.release) {
        await refreshEnrollmentGrade(
          ctx.db,
          assignment.sectionId,
          submission.studentId,
          `Graded: ${assignment.title}`,
        );

        const student = await ctx.db.studentProfile.findUnique({
          where: { id: submission.studentId },
          select: { userId: true },
        });
        if (student) {
          await ctx.db.notification.create({
            data: {
              userId: student.userId,
              type: "GRADE_RELEASED",
              title: `Grade posted: ${assignment.title}`,
              body: `${finalScore} / ${assignment.pointsPossible} (${letterFor(percent)})`,
              linkUrl: `/assignments/submissions/${input.submissionId}`,
            },
          });
        }
      }

      return grade;
    }),

  /** Returns work to the student for revision without recording a score. */
  returnForRevision: teacherProcedure
    .input(
      z.object({
        submissionId: z.string(),
        feedback: z.string().min(1).max(20_000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const submission = await ctx.db.submission.findUnique({
        where: { id: input.submissionId },
        select: {
          studentId: true,
          assignment: { select: { sectionId: true, title: true } },
        },
      });
      if (!submission) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Submission not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        submission.assignment.sectionId,
      );

      await ctx.db.$transaction([
        ctx.db.submission.update({
          where: { id: input.submissionId },
          data: { status: "RETURNED" },
        }),
        ctx.db.grade.upsert({
          where: { submissionId: input.submissionId },
          create: {
            submissionId: input.submissionId,
            graderId: ctx.session.user.id,
            status: "COMPLETED",
            feedback: input.feedback,
          },
          update: { feedback: input.feedback, graderId: ctx.session.user.id },
        }),
      ]);

      return { ok: true };
    }),

  /** Publishes every completed-but-unreleased grade for an assignment. */
  releaseAll: teacherProcedure
    .input(z.object({ assignmentId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const assignment = await ctx.db.assignment.findUnique({
        where: { id: input.assignmentId },
        select: { sectionId: true, title: true },
      });
      if (!assignment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Assignment not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        assignment.sectionId,
      );

      const pending = await ctx.db.grade.findMany({
        where: {
          status: "COMPLETED",
          submission: { assignmentId: input.assignmentId },
        },
        select: { id: true, submission: { select: { studentId: true } } },
      });

      const now = new Date();
      await ctx.db.grade.updateMany({
        where: { id: { in: pending.map((g) => g.id) } },
        data: { status: "RELEASED", releasedAt: now },
      });

      for (const grade of pending) {
        await refreshEnrollmentGrade(
          ctx.db,
          assignment.sectionId,
          grade.submission.studentId,
          `Released: ${assignment.title}`,
        );
      }

      return { released: pending.length };
    }),

  /** Excuses a student from an assignment so it stops counting against them. */
  excuse: teacherProcedure
    .input(z.object({ assignmentId: z.string(), studentId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const assignment = await ctx.db.assignment.findUnique({
        where: { id: input.assignmentId },
        select: { sectionId: true },
      });
      if (!assignment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Assignment not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        assignment.sectionId,
      );

      const existing = await ctx.db.submission.findFirst({
        where: { assignmentId: input.assignmentId, studentId: input.studentId },
        orderBy: { attempt: "desc" },
        select: { id: true },
      });

      return existing
        ? ctx.db.submission.update({
            where: { id: existing.id },
            data: { status: "EXCUSED" },
          })
        : ctx.db.submission.create({
            data: {
              assignmentId: input.assignmentId,
              studentId: input.studentId,
              status: "EXCUSED",
            },
          });
    }),

  /** Gradebook matrix for a section: roster × assignments. */
  gradebook: teacherProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);

      const [assignments, enrollments] = await Promise.all([
        ctx.db.assignment.findMany({
          where: { sectionId: input.sectionId, publishedAt: { not: null } },
          orderBy: { dueAt: "asc" },
          select: {
            id: true,
            title: true,
            type: true,
            pointsPossible: true,
            dueAt: true,
            category: { select: { id: true, name: true, weightPercent: true } },
          },
        }),
        ctx.db.enrollment.findMany({
          where: { sectionId: input.sectionId, status: "ACTIVE" },
          orderBy: { student: { user: { name: "asc" } } },
          select: {
            id: true,
            currentPercent: true,
            currentLetter: true,
            student: {
              select: {
                id: true,
                studentNumber: true,
                sex: true,
                info: true,
                user: { select: { name: true, image: true } },
                submissions: {
                  where: { assignment: { sectionId: input.sectionId } },
                  select: {
                    assignmentId: true,
                    status: true,
                    timeliness: true,
                    grade: {
                      select: { score: true, letter: true, status: true },
                    },
                  },
                },
              },
            },
          },
        }),
      ]);

      // "LastName, Firstname, M.", alphabetical by last name.
      const named = new Map(
        enrollments.map((e) => [
          e.id,
          recordName(
            readInfo(e.student.info),
            e.student.user.name ?? e.student.studentNumber,
          ),
        ]),
      );
      enrollments.sort((a, b) =>
        named.get(a.id)!.sortKey.localeCompare(named.get(b.id)!.sortKey),
      );

      return {
        assignments,
        rows: enrollments.map((enrollment) => ({
          enrollmentId: enrollment.id,
          student: {
            id: enrollment.student.id,
            studentNumber: enrollment.student.studentNumber,
            name: named.get(enrollment.id)!.name,
            sex: enrollment.student.sex,
            image: enrollment.student.user.image,
          },
          currentPercent: enrollment.currentPercent,
          currentLetter: enrollment.currentLetter,
          cells: Object.fromEntries(
            enrollment.student.submissions.map((submission) => [
              submission.assignmentId,
              {
                status: submission.status,
                timeliness: submission.timeliness,
                score: submission.grade?.score ?? null,
                letter: submission.grade?.letter ?? null,
                released: submission.grade?.status === "RELEASED",
              },
            ]),
          ),
        })),
      };
    }),

  /**
   * TLE grades for a class (Grades tab): Written Works 20% (Unit Questions +
   * Reviewer), Performance Tasks 60% (game stars out of the class goal),
   * Exams 20% (the Exam). See server/lib/tle-grade.ts.
   */
  tleGrades: teacherProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const [enrollments, section] = await Promise.all([
        ctx.db.enrollment.findMany({
          where: { sectionId: input.sectionId, status: "ACTIVE" },
          select: { studentId: true },
        }),
        ctx.db.section.findUniqueOrThrow({
          where: { id: input.sectionId },
          select: { course: { select: { code: true } } },
        }),
      ]);
      // Exams whose time is up but were never submitted (the student lost
      // the connection or closed the tab) are submitted with what was saved.
      const late = await ctx.db.assessmentAttempt.findMany({
        where: {
          assessmentId: examIdFor(input.sectionId, "exam"),
          status: "IN_PROGRESS",
          expiresAt: { lt: new Date(Date.now() - EXAM_GRACE_SECONDS * 1000) },
        },
        select: { id: true },
      });
      for (const attempt of late) await finishExamAttempt(ctx.db, attempt.id);

      const { goal, hasExam, rows } = await tleGradesForSection(
        ctx.db,
        input.sectionId,
        enrollments.map((e) => e.studentId),
      );
      return {
        goal,
        hasExam,
        games: gradedGames(section.course.code).map(
          (g) => GAMES[g as GameId]?.title ?? g,
        ),
        rows: Object.fromEntries(rows),
      };
    }),

  /** The game stars that count as a full Performance Task score in a class. */
  setGameStarGoal: teacherProcedure
    .input(
      z.object({
        sectionId: z.string(),
        goal: z.number().int().min(1).max(5000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      await ctx.db.section.update({
        where: { id: input.sectionId },
        data: { gameStarGoal: input.goal },
      });
      return { goal: input.goal };
    }),

  /** The school's sections (homerooms) a teacher can fill an empty class from. */
  homeroomsForClass: teacherProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      const section = await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        input.sectionId,
      );
      const [cls, rooms] = await Promise.all([
        ctx.db.section.findUnique({
          where: { id: section.id },
          select: { code: true },
        }),
        ctx.db.homeroom.findMany({
          where: { schoolId: section.schoolId },
          orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
          select: {
            id: true,
            name: true,
            gradeLevel: true,
            _count: { select: { students: true } },
          },
        }),
      ]);
      const code = cls?.code.trim().toLowerCase() ?? "";
      return {
        suggested:
          rooms.find((r) => r.name.trim().toLowerCase() === code)?.id ?? null,
        rooms: rooms.map((r) => ({
          id: r.id,
          label: `Grade ${r.gradeLevel} – ${r.name}`,
          learners: r._count.students,
        })),
      };
    }),

  /** Enrolls every learner of a section (homeroom) in this class. */
  enrollHomeroom: teacherProcedure
    .input(z.object({ sectionId: z.string(), homeroomId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const section = await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        input.sectionId,
      );
      const room = await ctx.db.homeroom.findFirst({
        where: { id: input.homeroomId, schoolId: section.schoolId },
        select: {
          students: {
            where: { user: { isActive: true } },
            select: { id: true },
          },
        },
      });
      if (!room)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Section not found.",
        });
      const ids = room.students.map((s) => s.id);
      await ctx.db.$transaction([
        ctx.db.enrollment.createMany({
          data: ids.map((studentId) => ({ sectionId: section.id, studentId })),
          skipDuplicates: true,
        }),
        ctx.db.enrollment.updateMany({
          where: {
            sectionId: section.id,
            studentId: { in: ids },
            status: { not: "ACTIVE" },
          },
          data: { status: "ACTIVE", droppedAt: null },
        }),
      ]);
      return { added: ids.length };
    }),

  /** Quizzes and Exams of a class that learners have answered (item analysis). */
  itemAnalysisSets: teacherProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const sets = await ctx.db.assessment.findMany({
        where: {
          sectionId: input.sectionId,
          bankForUnitId: null,
          attempts: { some: { status: { notIn: ["IN_PROGRESS", "VOIDED"] } } },
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          title: true,
          _count: {
            select: {
              attempts: {
                where: { status: { notIn: ["IN_PROGRESS", "VOIDED"] } },
              },
            },
          },
        },
      });
      return sets.map((x) => ({
        id: x.id,
        title: x.title,
        takers: x._count.attempts,
      }));
    }),

  /**
   * Item analysis of one quiz or Exam: for every question, how many learners
   * got it right (finished tries only, each learner's latest try), and how
   * many picked each choice. Hardest questions first.
   */
  itemAnalysis: teacherProcedure
    .input(z.object({ assessmentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const set = await ctx.db.assessment.findUnique({
        where: { id: input.assessmentId },
        select: {
          id: true,
          title: true,
          sectionId: true,
          questions: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              order: true,
              prompt: true,
              type: true,
              options: {
                orderBy: { order: "asc" },
                select: { id: true, label: true, text: true, isCorrect: true },
              },
            },
          },
          attempts: {
            where: { status: { notIn: ["IN_PROGRESS", "VOIDED"] } },
            orderBy: { submittedAt: "desc" },
            select: {
              studentId: true,
              responses: {
                select: {
                  questionId: true,
                  selectedOptionIds: true,
                  isCorrect: true,
                },
              },
            },
          },
        },
      });
      if (!set?.sectionId)
        throw new TRPCError({ code: "NOT_FOUND", message: "Not found." });
      await assertTeachesSection(ctx.db, ctx.session.user, set.sectionId);

      // Each learner's latest finished try.
      const seen = new Set<string>();
      const latest = set.attempts.filter((a) =>
        seen.has(a.studentId) ? false : (seen.add(a.studentId), true),
      );
      const questions = set.questions.map((q) => {
        let answered = 0;
        let right = 0;
        const picks = new Map<string, number>();
        for (const a of latest) {
          const r = a.responses.find((x) => x.questionId === q.id);
          if (!r) continue;
          answered++;
          if (r.isCorrect) right++;
          for (const o of r.selectedOptionIds)
            picks.set(o, (picks.get(o) ?? 0) + 1);
        }
        return {
          id: q.id,
          number: q.order,
          prompt: q.prompt,
          answered,
          right,
          percent: answered ? Math.round((right / answered) * 100) : null,
          options: q.options.map((o) => ({
            label: o.label,
            text: o.text,
            isCorrect: o.isCorrect,
            picks: picks.get(o.id) ?? 0,
          })),
        };
      });
      questions.sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101));
      return { title: set.title, takers: latest.length, questions };
    }),

  /**
   * The grade sheet of a class: every learner's grade in each term side by
   * side (typed grades win), grouped Male / Female on the page.
   */
  gradeSheet: teacherProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const first = await classRecord(ctx.db, input.sectionId, 1);
      const rest = first.singleTerm
        ? []
        : await Promise.all(
            ([2, 3] as const).map((t) =>
              classRecord(ctx.db, input.sectionId, t),
            ),
          );
      // A one-term class: its grades go under its own term.
      const records = first.singleTerm
        ? [1, 2, 3].map((n) => (n === first.term ? first : null))
        : [first, ...rest];
      return {
        singleTerm: first.singleTerm,
        classTerm: first.term,
        currentTerm: first.currentTerm,
        course: first.course,
        section: first.section,
        school: first.school,
        schoolYear: first.schoolYear,
        teacher: first.teacher,
        gradeLevel: first.gradeLevel,
        mps: records.map((r) => (r ? termExamMps(r) : null)),
        learners: first.learners.map((l) => ({
          id: l.id,
          name: l.name,
          sex: l.sex,
          grades: records.map((r) => {
            const x = r?.learners.find((y) => y.id === l.id);
            return {
              grade: x?.grade ?? null,
              typed: Boolean(x?.gradeTyped),
            };
          }),
        })),
      };
    }),

  /** Which terms this class may type grades for now (the admin's schedule). */
  /** The school's grade-encoding schedule, for the dashboard card. */
  encodingSchedule: teacherProcedure.query(async ({ ctx }) => {
    const schoolId = ctx.session.user.schoolId;
    if (!schoolId) return [];
    return ctx.db.encodingWindow.findMany({
      where: { schoolId },
      orderBy: { term: "asc" },
      select: { term: true, opensAt: true, closesAt: true },
    });
  }),

  encodingStatus: teacherProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      return encodingStatus(ctx.db, input.sectionId);
    }),

  /** The printable DepEd class record for one class and term. */
  classRecord: teacherProcedure
    .input(
      z.object({
        sectionId: z.string(),
        term: z.number().int().min(1).max(3),
        part: z.enum(["MUSIC", "ARTS", "PE", "HEALTH"]).nullish(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      return classRecord(
        ctx.db,
        input.sectionId,
        input.term as 1 | 2 | 3,
        input.part ?? null,
      );
    }),

  /** The class record: hand-kept score columns and every learner's score. */
  manualItems: teacherProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const items = await ctx.db.manualItem.findMany({
        where: { sectionId: input.sectionId },
        orderBy: [{ term: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          component: true,
          term: true,
          maxPoints: true,
          scores: { select: { studentId: true, score: true } },
        },
      });
      return items.map((i) => ({
        ...i,
        scores: Object.fromEntries(i.scores.map((x) => [x.studentId, x.score])),
      }));
    }),

  /** Adds a score column (a paper quiz, a project, a recitation…). */
  addManualItem: teacherProcedure
    .input(
      z.object({
        sectionId: z.string(),
        title: z.string().trim().min(1).max(80),
        component: z.enum(["WW", "PT", "QA"]),
        term: z.number().int().min(1).max(3),
        maxPoints: z.number().positive().max(1000),
        part: z.enum(["MUSIC", "ARTS", "PE", "HEALTH"]).nullish(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      await assertCanEncode(ctx.db, input.sectionId, input.term);
      // Summative Tests are made on their first score: never twice.
      if (/^(summative test \d|term exam)$/i.test(input.title)) {
        const same = await ctx.db.manualItem.findFirst({
          where: {
            sectionId: input.sectionId,
            term: input.term,
            part: input.part ?? null,
            component: input.component,
            title: { equals: input.title, mode: "insensitive" },
          },
          select: { id: true },
        });
        if (same) return same;
      }
      return ctx.db.manualItem.create({
        data: { ...input, createdById: ctx.session.user.id },
        select: { id: true },
      });
    }),

  /** Removes a score column and all its scores. */
  /** Change a column's perfect score (not below a score already typed). */
  setManualMax: teacherProcedure
    .input(
      z.object({
        itemId: z.string(),
        maxPoints: z.number().positive().max(1000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.db.manualItem.findUnique({
        where: { id: input.itemId },
        select: {
          sectionId: true,
          term: true,
          scores: { select: { score: true } },
        },
      });
      if (!item) throw new TRPCError({ code: "NOT_FOUND" });
      await assertTeachesSection(ctx.db, ctx.session.user, item.sectionId);
      await assertCanEncode(ctx.db, item.sectionId, item.term);
      const top = Math.max(0, ...item.scores.map((x) => x.score));
      if (top > input.maxPoints) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `A learner already has ${top} in this column. The perfect score can't be lower than that.`,
        });
      }
      await ctx.db.manualItem.update({
        where: { id: input.itemId },
        data: { maxPoints: input.maxPoints },
      });
      return { ok: true };
    }),

  deleteManualItem: teacherProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.db.manualItem.findUnique({
        where: { id: input.itemId },
        select: { sectionId: true, term: true },
      });
      if (!item) return { ok: true };
      await assertTeachesSection(ctx.db, ctx.session.user, item.sectionId);
      await assertCanEncode(ctx.db, item.sectionId, item.term);
      await ctx.db.manualItem.delete({ where: { id: input.itemId } });
      return { ok: true };
    }),

  /** Saves (or clears, with null) one learner's score in a column. */
  /** Male / Female for a learner of this class, so the class record splits them. */
  /** Takes a learner off the class (transferred / dropped) or brings them back. Scores are kept. */
  setLearnerStatus: teacherProcedure
    .input(
      z.object({
        sectionId: z.string(),
        studentId: z.string(),
        status: z.enum(["ACTIVE", "DROPPED", "WITHDRAWN"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      await assertCanEncode(ctx.db, input.sectionId, null);
      const res = await ctx.db.enrollment.updateMany({
        where: { sectionId: input.sectionId, studentId: input.studentId },
        data: {
          status: input.status,
          droppedAt: input.status === "ACTIVE" ? null : new Date(),
        },
      });
      if (res.count === 0)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "That learner isn't in this class.",
        });
      return { ok: true };
    }),

  setLearnerSex: teacherProcedure
    .input(
      z.object({
        sectionId: z.string(),
        studentId: z.string(),
        sex: z.enum(["M", "F"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const enrolled = await ctx.db.enrollment.findFirst({
        where: { sectionId: input.sectionId, studentId: input.studentId },
        select: { id: true },
      });
      if (!enrolled)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "That learner isn't in this class.",
        });
      await ctx.db.studentProfile.update({
        where: { id: input.studentId },
        data: { sex: input.sex },
      });
      return { ok: true };
    }),

  /** Class record source: Momo's online course work, or typed grades only. */
  setGradeSource: teacherProcedure
    .input(
      z.object({ sectionId: z.string(), source: z.enum(["ONLINE", "MANUAL"]) }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      await assertCanEncode(ctx.db, input.sectionId, null);
      await ctx.db.section.update({
        where: { id: input.sectionId },
        data: { gradeSource: input.source },
      });
      return { ok: true };
    }),

  /** Type (or clear, with null) a score over one of Momo's own columns. */
  setCellScore: teacherProcedure
    .input(
      z.object({
        sectionId: z.string(),
        studentId: z.string(),
        columnId: z.string().min(1).max(64),
        score: z.number().min(0).max(1000).nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const gradeTerm = /^grade:([123])(?::[A-Z]+)?$/.exec(input.columnId)?.[1];
      await assertCanEncode(
        ctx.db,
        input.sectionId,
        gradeTerm ? Number(gradeTerm) : null,
      );
      if (
        input.columnId.startsWith("grade:") &&
        input.score !== null &&
        (!Number.isInteger(input.score) ||
          input.score < 60 ||
          input.score > 100)
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "A grade goes from 60 to 100.",
        });
      }
      const enrolled = await ctx.db.enrollment.findFirst({
        where: { sectionId: input.sectionId, studentId: input.studentId },
        select: { id: true },
      });
      if (!enrolled)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "That learner isn't in this class.",
        });
      const where = {
        sectionId_studentId_columnId: {
          sectionId: input.sectionId,
          studentId: input.studentId,
          columnId: input.columnId,
        },
      };
      if (input.score === null) {
        await ctx.db.scoreOverride.deleteMany({
          where: where.sectionId_studentId_columnId,
        });
      } else {
        await ctx.db.scoreOverride.upsert({
          where,
          create: { ...where.sectionId_studentId_columnId, score: input.score },
          update: { score: input.score },
        });
      }
      return { ok: true };
    }),

  setManualScore: teacherProcedure
    .input(
      z.object({
        itemId: z.string(),
        studentId: z.string(),
        score: z.number().min(0).nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.db.manualItem.findUnique({
        where: { id: input.itemId },
        select: { sectionId: true, maxPoints: true, term: true },
      });
      if (!item)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "That column was removed.",
        });
      await assertTeachesSection(ctx.db, ctx.session.user, item.sectionId);
      await assertCanEncode(ctx.db, item.sectionId, item.term);
      if (input.score !== null && input.score > item.maxPoints) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `The highest score for this column is ${item.maxPoints}.`,
        });
      }
      const enrolled = await ctx.db.enrollment.findFirst({
        where: { sectionId: item.sectionId, studentId: input.studentId },
        select: { id: true },
      });
      if (!enrolled)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "That learner isn't in this class.",
        });
      if (input.score === null) {
        await ctx.db.manualScore.deleteMany({
          where: { itemId: input.itemId, studentId: input.studentId },
        });
      } else {
        await ctx.db.manualScore.upsert({
          where: {
            itemId_studentId: {
              itemId: input.itemId,
              studentId: input.studentId,
            },
          },
          create: {
            itemId: input.itemId,
            studentId: input.studentId,
            score: input.score,
          },
          update: { score: input.score },
        });
      }
      return { ok: true };
    }),

  /**
   * A student's DepEd report card (SF9): one row per learning area with the
   * three term grades (one grade for TLE, a one-term subject), final rating and remarks. Classes in the same
   * learning area (two TLE classes, say) count as one subject.
   */
  reportCard: teacherProcedure
    .input(z.object({ studentId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertStudentAccess(ctx.db, ctx.session.user, input.studentId);
      return buildReportCard(ctx.db, input.studentId);
    }),

  /**
   * A student's record: every course they have taken, in every school
   * year, with the quizzes they took in each (Unit Questions, quiz and
   * exam assignments, Live Quizzes), plus their CB-NAT Review tries.
   */
  studentRecord: teacherProcedure
    .input(z.object({ studentId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertStudentAccess(ctx.db, ctx.session.user, input.studentId);
      const studentId = input.studentId;

      const student = await ctx.db.studentProfile.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          studentNumber: true,
          gradeLevel: true,
          homeroom: true,
          section: { select: { name: true } },
          user: { select: { name: true } },
          enrollments: {
            select: {
              id: true,
              status: true,
              enrolledAt: true,
              droppedAt: true,
              section: {
                select: {
                  id: true,
                  code: true,
                  term: {
                    select: {
                      id: true,
                      name: true,
                      schoolYear: true,
                      startDate: true,
                      isCurrent: true,
                    },
                  },
                  course: {
                    select: {
                      code: true,
                      name: true,
                      department: { select: { code: true } },
                    },
                  },
                  teacher: {
                    select: { user: { select: { name: true, title: true } } },
                  },
                  assessments: {
                    where: {
                      // Unit Questions, and the course Reviewer
                      OR: [{ unitId: { not: null } }, EXAM_WHERE],
                      assignmentId: null,
                      publishedAt: { not: null },
                    },
                    select: {
                      id: true,
                      title: true,
                      totalPoints: true,
                      unit: { select: { order: true, title: true } },
                      attempts: {
                        where: { studentId },
                        orderBy: { attempt: "asc" },
                        select: {
                          status: true,
                          totalScore: true,
                          autoScore: true,
                          startedAt: true,
                          submittedAt: true,
                        },
                      },
                    },
                  },
                  assignments: {
                    where: {
                      publishedAt: { not: null },
                      OR: [
                        { type: { in: ["QUIZ", "EXAM"] } },
                        { assessment: { isNot: null } },
                      ],
                    },
                    orderBy: { dueAt: "asc" },
                    select: {
                      id: true,
                      title: true,
                      type: true,
                      pointsPossible: true,
                      dueAt: true,
                      submissions: {
                        where: { studentId },
                        orderBy: { attempt: "desc" },
                        take: 1,
                        select: {
                          status: true,
                          submittedAt: true,
                          grade: { select: { score: true, status: true } },
                        },
                      },
                    },
                  },
                  liveGames: {
                    where: { players: { some: { studentId } } },
                    orderBy: { createdAt: "asc" },
                    select: {
                      id: true,
                      createdAt: true,
                      assessment: { select: { title: true } },
                      players: { select: { studentId: true, score: true } },
                    },
                  },
                },
              },
            },
          },
          natAttempts: {
            where: { status: { not: "IN_PROGRESS" } },
            orderBy: { startedAt: "asc" },
            select: {
              id: true,
              attempt: true,
              score: true,
              submittedAt: true,
              startedAt: true,
              test: {
                select: {
                  title: true,
                  subject: true,
                  _count: { select: { questions: true } },
                },
              },
            },
          },
        },
      });
      if (!student) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Student not found.",
        });
      }

      type QuizRow = {
        key: string;
        title: string;
        kind: "QUIZ" | "EXAM" | "LIVE";
        date: Date;
        score: number | null;
        possible: number | null;
        /** Short note, e.g. "2 tries", "Not checked yet", "Place 3 of 25". */
        note: string | null;
        state: "DONE" | "PENDING" | "MISSING" | "EXCUSED";
      };
      const now = new Date();

      const courses = student.enrollments.map((enrollment) => {
        const { section } = enrollment;
        const quizzes: QuizRow[] = [];

        // Unit Questions: every unit, checked once answered. The best
        // finished try counts.
        const units = [...section.assessments]
          // the Exam (no unit) after the units
          .sort((a, b) => (a.unit?.order ?? 999) - (b.unit?.order ?? 999))
          .map((assessment) => {
            const scoreOf = (a: (typeof assessment.attempts)[number]) =>
              a.totalScore ?? a.autoScore ?? 0;
            let best: (typeof assessment.attempts)[number] | null = null;
            for (const a of assessment.attempts) {
              if (a.status !== "GRADED" && a.status !== "SUBMITTED") continue;
              if (!best || scoreOf(a) > scoreOf(best)) best = a;
            }
            return {
              key: assessment.id,
              order: assessment.unit?.order ?? null,
              title: !assessment.unit
                ? assessment.title
                : /^unit\s/i.test(assessment.unit.title)
                  ? assessment.unit.title
                  : `Unit ${assessment.unit.order}: ${assessment.unit.title}`,
              state: best
                ? ("DONE" as const)
                : assessment.attempts.length > 0
                  ? ("IN_PROGRESS" as const)
                  : ("NOT_TAKEN" as const),
              date: best?.submittedAt ?? null,
              score: best ? round(scoreOf(best)) : null,
              possible: assessment.totalPoints,
              tries: assessment.attempts.length,
            };
          });

        // Quiz and exam assignments, scored once the grade is released.
        for (const assignment of section.assignments) {
          const submission = assignment.submissions[0];
          const grade = submission?.grade;
          const releasedScore =
            grade?.status === "RELEASED" ? grade.score : null;
          const state: QuizRow["state"] =
            submission?.status === "EXCUSED"
              ? "EXCUSED"
              : releasedScore !== null
                ? "DONE"
                : submission?.status === "MISSING" ||
                    (!submission && assignment.dueAt < now)
                  ? "MISSING"
                  : "PENDING";
          quizzes.push({
            key: `asg-${assignment.id}`,
            title: assignment.title,
            kind: assignment.type === "EXAM" ? "EXAM" : "QUIZ",
            date: submission?.submittedAt ?? assignment.dueAt,
            score: state === "MISSING" ? 0 : releasedScore,
            possible: assignment.pointsPossible,
            note:
              state === "PENDING"
                ? submission
                  ? "Not checked yet"
                  : "Not yet submitted"
                : null,
            state,
          });
        }

        // Live Quizzes: points earned and place in the class.
        for (const game of section.liveGames) {
          const me = game.players.find((p) => p.studentId === studentId);
          if (!me) continue;
          const place =
            game.players.filter((p) => p.score > me.score).length + 1;
          quizzes.push({
            key: `live-${game.id}`,
            title: `Live Quiz — ${game.assessment.title}`,
            kind: "LIVE",
            date: game.createdAt,
            score: me.score,
            possible: null,
            note: `Place ${place} of ${game.players.length}`,
            state: "DONE",
          });
        }

        quizzes.sort((a, b) => a.date.getTime() - b.date.getTime());

        let sum = 0;
        let counted = 0;
        for (const q of [...units, ...quizzes]) {
          if (q.score === null || !q.possible) continue;
          sum += q.score / q.possible;
          counted += 1;
        }

        const teacher = section.teacher.user;
        return {
          enrollmentId: enrollment.id,
          subject: subjectLabel(section.course),
          courseName: section.course.name,
          sectionCode: section.code,
          teacher: [teacher.title, teacher.name].filter(Boolean).join(" "),
          term: section.term,
          status: enrollment.status,
          enrolledAt: enrollment.enrolledAt,
          droppedAt: enrollment.droppedAt,
          unitsDone: units.filter((u) => u.state === "DONE").length,
          quizAverage: counted > 0 ? round((sum / counted) * 100) : null,
          units,
          quizzes,
        };
      });

      // Newest school year first; within a year, by subject.
      courses.sort(
        (a, b) =>
          b.term.startDate.getTime() - a.term.startDate.getTime() ||
          a.subject.localeCompare(b.subject) ||
          a.sectionCode.localeCompare(b.sectionCode),
      );

      return {
        student: {
          id: student.id,
          name: student.user.name ?? "Student",
          studentNumber: student.studentNumber,
          gradeLevel: student.gradeLevel,
          section: student.section?.name ?? student.homeroom ?? null,
        },
        courses,
        nat: student.natAttempts.map((a) => ({
          id: a.id,
          test: a.test.title,
          subject: a.test.subject,
          attempt: a.attempt,
          score: a.score,
          possible: a.test._count.questions,
          date: a.submittedAt ?? a.startedAt,
        })),
      };
    }),
});

/**
 * A student's DepEd report card (SF9): one row per learning area with the
 * term grades, final rating and remarks. Shared by teachers (Grades) and
 * parents (parent portal); callers check access first.
 */
export async function buildReportCard(db: PrismaClient, studentId: string) {
  const term = await db.term.findFirst({
    where: { isCurrent: true },
    select: { id: true, schoolYear: true, startDate: true, endDate: true },
  });

  const student = await db.studentProfile.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      studentNumber: true,
      gradeLevel: true,
      info: true,
      homeroom: true,
      section: { select: { name: true } },
      user: {
        select: {
          name: true,
          school: { select: { name: true, depedId: true, address: true } },
        },
      },
      enrollments: {
        where: { status: "ACTIVE", section: { termId: term?.id ?? "" } },
        select: {
          section: {
            select: {
              id: true,
              code: true,
              gradeSource: true,
              gradingTerm: true,
              course: {
                select: {
                  code: true,
                  name: true,
                  department: { select: { code: true } },
                },
              },
              teacher: {
                select: { user: { select: { name: true, title: true } } },
              },
              assignments: {
                where: { publishedAt: { not: null } },
                select: {
                  id: true,
                  type: true,
                  pointsPossible: true,
                  dueAt: true,
                  category: { select: { name: true } },
                  submissions: {
                    where: { studentId: studentId },
                    orderBy: { attempt: "desc" },
                    take: 1,
                    select: {
                      status: true,
                      grade: { select: { score: true, status: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!student || !term) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Student not found.",
    });
  }

  // Group the student's classes into report-card subjects.
  type Subject = {
    key: string;
    area: LearningArea | null;
    name: string;
    classes: string[];
    items: Record<1 | 2 | 3, ScoredItem[]>;
    /** Term grades the teacher typed in the class record (they win). */
    typedGrade: Partial<Record<1 | 2 | 3, number>>;
    /** MAPEH parts (Music, Arts, PE, Health): their own scores and typed grades. */
    parts: Partial<
      Record<
        MapehPart,
        {
          items: Record<1 | 2 | 3, ScoredItem[]>;
          typed: Partial<Record<1 | 2 | 3, number>>;
        }
      >
    >;
  };
  const subjects = new Map<string, Subject>();
  for (const { section } of student.enrollments) {
    const area = learningAreaOf(section.course);
    const key = area ?? section.course.code;
    let subject = subjects.get(key);
    if (!subject) {
      subject = {
        key,
        area,
        name: area
          ? (LEARNING_AREAS.find((a) => a.id === area)?.name ?? key)
          : section.course.name,
        classes: [],
        items: { 1: [], 2: [], 3: [] },
        typedGrade: {},
        parts: {},
      };
      subjects.set(key, subject);
    }
    const teacher = section.teacher.user;
    const line = `${section.course.name} — ${[teacher.title, teacher.name].filter(Boolean).join(" ")}`;
    if (!subject.classes.includes(line)) subject.classes.push(line);

    // A term grade typed in the class record ("grade:1"…) replaces the computed one.
    const typedHere = await loadTyped(db, section.id, [studentId]);
    for (const n of [1, 2, 3] as const) {
      // A one-term class only has a grade in its own term.
      if (section.gradingTerm && n !== section.gradingTerm) continue;
      const g = typedHere(studentId, `grade:${n}`);
      if (g !== undefined) subject.typedGrade[n] = g;
      if (area === "MAPEH")
        for (const p of MAPEH_PARTS) {
          const pg = typedHere(studentId, `grade:${n}:${p.id}`);
          if (pg === undefined) continue;
          const slot = (subject.parts[p.id] ??= {
            items: { 1: [], 2: [], 3: [] },
            typed: {},
          });
          slot.typed[n] = pg;
        }
    }

    // TLE: Unit Questions + Reviewer, game stars and the Exam (not
    // assignments), so unfinished work lowers the grade.
    if (area === "TLE") {
      const tleTerms = section.gradingTerm
        ? [section.gradingTerm as 1 | 2 | 3]
        : ([1, 2, 3] as const);
      for (const n of tleTerms) {
        const tle = (
          await tleGradesForSection(db, section.id, [studentId], n)
        ).rows.get(studentId);
        if (tle?.ww)
          subject.items[n].push({
            component: "WW",
            score: tle.ww.score,
            possible: tle.ww.possible,
          });
        if (tle && tle.pt.possible > 0)
          subject.items[n].push({
            component: "PT",
            score: tle.pt.score,
            possible: tle.pt.possible,
          });
        if (tle?.qa)
          subject.items[n].push({
            component: "QA",
            score: tle.qa.score,
            possible: tle.qa.possible,
          });
      }
      continue;
    }

    // Scores the teacher typed in the class record over Momo's.
    const typed = await loadTyped(db, section.id, [studentId]);
    // "Input grades manually": only the teacher's own columns count.
    const manualOnly = section.gradeSource === "MANUAL";

    // The course Exam (Grade 10 core subjects) counts toward Exams in
    // the term it was taken, once the teacher has opened it. Missing
    // it counts as 0, like any missed Exam; one still being taken is
    // left out until it is submitted.
    if (!manualOnly && examKindOf(section.course.code) && !isSingleTerm(area)) {
      const exam = await db.assessment.findUnique({
        where: { id: examIdFor(section.id, "exam") },
        select: {
          totalPoints: true,
          publishedAt: true,
          attempts: {
            where: { studentId: studentId, status: { not: "VOIDED" } },
            select: {
              status: true,
              totalScore: true,
              autoScore: true,
              submittedAt: true,
            },
          },
        },
      });
      if (exam?.publishedAt && exam.totalPoints > 0) {
        const scoreOf = (a: {
          totalScore: number | null;
          autoScore: number | null;
        }) => a.totalScore ?? a.autoScore ?? 0;
        const done = exam.attempts.filter((a) => a.status !== "IN_PROGRESS");
        const best = done.reduce<(typeof done)[number] | null>(
          (top, a) => (!top || scoreOf(a) > scoreOf(top) ? a : top),
          null,
        );
        const taking = exam.attempts.some((a) => a.status === "IN_PROGRESS");
        const mine = typed(studentId, "exam");
        if (best || !taking || mine !== undefined) {
          const when = best?.submittedAt ?? exam.publishedAt;
          const examTerm = (section.gradingTerm ??
            termOf(when, term.startDate, term.endDate)) as 1 | 2 | 3;
          subject.items[examTerm].push({
            component: "QA",
            score: mine ?? (best ? scoreOf(best) : 0),
            possible: exam.totalPoints,
          });
        }
      }
    }

    // The teacher's hand-kept scores (class record), in their own term.
    const manual = await db.manualScore.findMany({
      where: { studentId: studentId, item: { sectionId: section.id } },
      select: {
        score: true,
        item: {
          select: {
            title: true,
            createdAt: true,
            component: true,
            term: true,
            part: true,
            maxPoints: true,
          },
        },
      },
    });
    for (const m of manual) {
      const termNo = (section.gradingTerm ??
        (isSingleTerm(area) ? 1 : Math.min(3, Math.max(1, m.item.term)))) as
        1 | 2 | 3;
      // Summative Tests in a skipped term show but don't count.
      const madeIn = isSingleTerm(area)
        ? termOf(m.item.createdAt, term.startDate, term.endDate)
        : termNo;
      if (!countsInGrade(m.item.title, madeIn, isFrozenSection(section.code)))
        continue;
      // A MAPEH part's column counts toward that part's grade.
      if (area === "MAPEH" && isMapehPart(m.item.part)) {
        const slot = (subject.parts[m.item.part] ??= {
          items: { 1: [], 2: [], 3: [] },
          typed: {},
        });
        slot.items[termNo].push({
          component: m.item.component as "WW" | "PT" | "QA",
          score: m.score,
          possible: m.item.maxPoints,
          ...(m.item.component === "QA" && !isFrozenSection(section.code)
            ? { exam: examPartOf(m.item.title) }
            : {}),
        });
        continue;
      }
      subject.items[termNo].push({
        component: m.item.component as "WW" | "PT" | "QA",
        score: m.score,
        possible: m.item.maxPoints,
        ...(m.item.component === "QA" && !isFrozenSection(section.code)
          ? { exam: examPartOf(m.item.title) }
          : {}),
      });
    }

    for (const assignment of manualOnly ? [] : section.assignments) {
      const submission = assignment.submissions[0];
      // A score typed in the class record comes first.
      let score: number | null = typed(studentId, assignment.id) ?? null;
      if (score !== null) {
        // kept as typed
      } else if (submission?.status === "MISSING") score = 0;
      else if (
        submission?.status !== "EXCUSED" &&
        submission?.grade?.status === "RELEASED" &&
        submission.grade.score !== null
      ) {
        score = submission.grade.score;
      }
      if (score === null || assignment.pointsPossible <= 0) continue;
      // A one-term subject (TLE) puts all its work toward one grade.
      const termNo = (section.gradingTerm ??
        (isSingleTerm(area)
          ? 1
          : termOf(assignment.dueAt, term.startDate, term.endDate))) as
        1 | 2 | 3;
      subject.items[termNo].push({
        component: componentOf(assignment),
        score,
        possible: assignment.pointsPossible,
      });
    }
  }

  const toRow = (subject: Subject | undefined, name: string, key: string) => {
    const area = subject?.area ?? (key as LearningArea);
    const singleTerm = isSingleTerm(area);
    const terms = singleTerm
      ? [
          subject
            ? (subject.typedGrade[1] ??
              termGrade(subject.area, subject.items[1]))
            : null,
        ]
      : ([1, 2, 3] as const).map((n) => {
          if (!subject) return null;
          if (subject.typedGrade[n] !== undefined) return subject.typedGrade[n];
          // MAPEH: the average of its parts' grades, when they have any.
          const partGrades = Object.values(subject.parts)
            .map((p) => p.typed[n] ?? termGrade("MAPEH", p.items[n]))
            .filter((g): g is number => g !== null);
          if (partGrades.length)
            return Math.round(
              partGrades.reduce((a, b) => a + b, 0) / partGrades.length,
            );
          return termGrade(subject.area, subject.items[n]);
        });
    const final = terms.every((g) => g !== null)
      ? Math.round(
          terms.reduce<number>((sum, g) => sum + (g ?? 0), 0) / terms.length,
        )
      : null;
    return {
      key,
      name,
      inMomo: !!subject,
      classes: subject?.classes ?? [],
      singleTerm,
      terms,
      final,
      remarks: final === null ? null : final >= 75 ? "Passed" : "Failed",
    };
  };

  // Junior High uses the fixed DepEd learning areas; Senior High lists
  // each subject the student takes.
  const juniorHigh = student.gradeLevel <= 10;
  const rows = juniorHigh
    ? [
        ...LEARNING_AREAS.map((a) => toRow(subjects.get(a.id), a.name, a.id)),
        ...[...subjects.values()]
          .filter((s) => s.area === null)
          .map((s) => toRow(s, s.name, s.key)),
      ]
    : [...subjects.values()].map((s) => toRow(s, s.name, s.key));

  const finals = rows.map((r) => r.final);
  const generalAverage =
    rows.length > 0 && finals.every((f) => f !== null)
      ? round(
          finals.reduce<number>((sum, f) => sum + (f ?? 0), 0) / finals.length,
          2,
        )
      : null;

  const span = term.endDate.getTime() - term.startDate.getTime();
  return {
    student: {
      id: student.id,
      name: recordName(
        readInfo(student.info),
        student.user.name ?? student.studentNumber,
      ).name,
      lrn: student.studentNumber,
      gradeLevel: student.gradeLevel,
      section: student.section?.name ?? student.homeroom ?? null,
    },
    school: student.user.school,
    schoolYear: term.schoolYear,
    /** First day of each term, then the last day of the year. */
    termDates: [0, 1, 2, 3].map(
      (i) => new Date(term.startDate.getTime() + (span * i) / 3),
    ),
    juniorHigh,
    rows,
    generalAverage,
  };
}
