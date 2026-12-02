import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  studentProcedure,
  teacherProcedure,
} from "~/server/api/trpc";
import { letterFor, refreshEnrollmentGrade, round } from "~/server/lib/grading";
import {
  assertEnrolled,
  assertSectionAccess,
  assertTeachesSection,
} from "~/server/lib/permissions";
import {
  UNIT_ACTIVITY_POINTS,
  ensureUnitActivity,
} from "~/server/lib/unit-activity";
import {
  EXAM_GRACE_SECONDS,
  EXAM_MAX_LEAVES,
  EXAM_MINUTES,
  EXAM_SETS,
  SAMPLE_EXAM_TRIES,
  examKindOfId,
  isSampleStudent,
  EXAM_WHERE,
  ensureExam,
  isExamId,
  personalizeExam,
} from "~/server/lib/exam";
import type { Prisma, PrismaClient } from "../../../../generated/prisma";

/** Question types the engine can score without a human in the loop. */
const AUTO_SCORED = [
  "MULTIPLE_CHOICE",
  "MULTI_SELECT",
  "TRUE_FALSE",
  "NUMERIC",
];

export const assessmentRouter = createTRPCRouter({
  /** Assessments visible in a section, with the caller's attempt history. */
  listForSection: protectedProcedure
    .input(z.object({ sectionId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertSectionAccess(ctx.db, ctx.session.user, input.sectionId);

      return ctx.db.assessment.findMany({
        where: {
          sectionId: input.sectionId,
          // Live Quiz question banks are not assessments students take.
          bankForUnitId: null,
          ...(ctx.session.user.role === "STUDENT"
            ? { publishedAt: { not: null } }
            : {}),
        },
        orderBy: { opensAt: "asc" },
        select: {
          id: true,
          title: true,
          instructions: true,
          standards: true,
          totalPoints: true,
          timeLimitMinutes: true,
          maxAttempts: true,
          opensAt: true,
          closesAt: true,
          lockdownEnabled: true,
          publishedAt: true,
          _count: { select: { questions: true } },
          attempts: {
            where: { studentId: ctx.session.user.studentId ?? "" },
            orderBy: { attempt: "desc" },
            select: {
              id: true,
              attempt: true,
              status: true,
              startedAt: true,
              submittedAt: true,
              expiresAt: true,
              totalScore: true,
            },
          },
        },
      });
    }),

  /**
   * Opens (or resumes) an attempt. The deadline is computed once at start so a
   * page reload cannot extend it; accommodations add their extra minutes here.
   */
  startAttempt: studentProcedure
    .input(z.object({ assessmentId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const assessment = await ctx.db.assessment.findUnique({
        where: { id: input.assessmentId },
        select: {
          id: true,
          sectionId: true,
          maxAttempts: true,
          timeLimitMinutes: true,
          opensAt: true,
          closesAt: true,
          publishedAt: true,
        },
      });
      if (!assessment?.publishedAt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Assessment not found.",
        });
      }
      await assertEnrolled(ctx.db, ctx.session.user, assessment.sectionId);

      const now = new Date();
      if (assessment.opensAt && now < assessment.opensAt) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This assessment has not opened yet.",
        });
      }
      if (assessment.closesAt && now > assessment.closesAt) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This assessment is closed.",
        });
      }

      const existing = await ctx.db.assessmentAttempt.findFirst({
        where: { assessmentId: assessment.id, studentId: ctx.studentId },
        orderBy: { attempt: "desc" },
        select: { id: true, attempt: true, status: true, expiresAt: true },
      });

      if (existing?.status === "IN_PROGRESS") {
        if (existing.expiresAt && now > existing.expiresAt) {
          await ctx.db.assessmentAttempt.update({
            where: { id: existing.id },
            data: { status: "EXPIRED" },
          });
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Your previous attempt ran out of time.",
          });
        }
        return { attemptId: existing.id, resumed: true };
      }

      const used = existing?.attempt ?? 0;
      if (used >= assessment.maxAttempts) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You have used all attempts for this assessment.",
        });
      }

      // Extended-time accommodations lengthen the window.
      const accommodation = await ctx.db.accommodation.findFirst({
        where: {
          studentId: ctx.studentId,
          type: "EXTENDED_TIME",
          OR: [{ activeTo: null }, { activeTo: { gt: now } }],
        },
        select: { multiplier: true },
      });

      const baseMinutes = assessment.timeLimitMinutes ?? 0;
      const extraMinutes = accommodation
        ? Math.round(baseMinutes * (accommodation.multiplier - 1))
        : 0;
      const expiresAt =
        baseMinutes > 0
          ? new Date(now.getTime() + (baseMinutes + extraMinutes) * 60_000)
          : null;

      const attempt = await ctx.db.assessmentAttempt.create({
        data: {
          assessmentId: assessment.id,
          studentId: ctx.studentId,
          attempt: used + 1,
          status: "IN_PROGRESS",
          startedAt: now,
          expiresAt,
          extraMinutes,
        },
      });

      return { attemptId: attempt.id, resumed: false };
    }),

  /**
   * The full attempt state driving the test-taker: questions (with correct
   * answers stripped), saved responses, flags and the remaining time.
   */
  getAttempt: studentProcedure
    .input(z.object({ attemptId: z.string() }))
    .query(async ({ ctx, input }) => {
      const attempt = await ctx.db.assessmentAttempt.findFirst({
        where: { id: input.attemptId, studentId: ctx.studentId },
        select: {
          id: true,
          attempt: true,
          status: true,
          startedAt: true,
          expiresAt: true,
          submittedAt: true,
          lastAutosaveAt: true,
          extraMinutes: true,
          totalScore: true,
          assessment: {
            select: {
              id: true,
              title: true,
              instructions: true,
              standards: true,
              totalPoints: true,
              timeLimitMinutes: true,
              allowScratchpad: true,
              allowAttachments: true,
              lockdownEnabled: true,
              section: {
                select: {
                  id: true,
                  code: true,
                  period: true,
                  course: { select: { name: true, code: true } },
                },
              },
              questions: {
                orderBy: { order: "asc" },
                select: {
                  id: true,
                  order: true,
                  type: true,
                  prompt: true,
                  helperText: true,
                  points: true,
                  options: {
                    orderBy: { order: "asc" },
                    // isCorrect is deliberately not selected while testing.
                    select: {
                      id: true,
                      label: true,
                      text: true,
                      description: true,
                    },
                  },
                },
              },
            },
          },
          responses: {
            select: {
              questionId: true,
              selectedOptionIds: true,
              textAnswer: true,
              numericAnswer: true,
              scratchpad: true,
              isFlagged: true,
              isAnswered: true,
              updatedAt: true,
              attachments: {
                select: {
                  file: {
                    select: {
                      id: true,
                      url: true,
                      fileName: true,
                      sizeBytes: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Attempt not found.",
        });
      }

      const now = Date.now();
      const secondsRemaining = attempt.expiresAt
        ? Math.max(0, Math.floor((attempt.expiresAt.getTime() - now) / 1000))
        : null;

      const answered = attempt.responses.filter((r) => r.isAnswered).length;
      const flagged = attempt.responses.filter((r) => r.isFlagged).length;

      return {
        ...attempt,
        secondsRemaining,
        progress: {
          answered,
          flagged,
          total: attempt.assessment.questions.length,
          unanswered: attempt.assessment.questions.length - answered,
        },
      };
    }),

  /** Autosaves a single response; also carries the flag and scratchpad state. */
  saveResponse: studentProcedure
    .input(
      z.object({
        attemptId: z.string(),
        questionId: z.string(),
        selectedOptionIds: z.array(z.string()).max(10).optional(),
        textAnswer: z.string().max(50_000).optional(),
        numericAnswer: z.number().optional(),
        scratchpad: z.string().max(20_000).optional(),
        isFlagged: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const attempt = await requireOpenAttempt(
        ctx.db,
        input.attemptId,
        ctx.studentId,
      );

      const question = await ctx.db.question.findFirst({
        where: { id: input.questionId, assessmentId: attempt.assessmentId },
        select: { id: true, type: true, options: { select: { id: true } } },
      });
      if (!question) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "That question is not part of this assessment.",
        });
      }

      const selected = input.selectedOptionIds ?? [];
      if (selected.length > 0) {
        const valid = new Set(question.options.map((o) => o.id));
        if (selected.some((id) => !valid.has(id))) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Unknown answer option.",
          });
        }
        if (question.type !== "MULTI_SELECT" && selected.length > 1) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "This question accepts a single answer.",
          });
        }
      }

      const isAnswered =
        selected.length > 0 ||
        Boolean(input.textAnswer?.trim()) ||
        input.numericAnswer !== undefined;

      const now = new Date();
      const [response] = await ctx.db.$transaction([
        ctx.db.questionResponse.upsert({
          where: {
            attemptId_questionId: {
              attemptId: input.attemptId,
              questionId: input.questionId,
            },
          },
          create: {
            attemptId: input.attemptId,
            questionId: input.questionId,
            selectedOptionIds: selected,
            textAnswer: input.textAnswer,
            numericAnswer: input.numericAnswer,
            scratchpad: input.scratchpad,
            isFlagged: input.isFlagged ?? false,
            isAnswered,
            answeredAt: isAnswered ? now : null,
          },
          update: {
            ...(input.selectedOptionIds !== undefined
              ? { selectedOptionIds: selected }
              : {}),
            ...(input.textAnswer !== undefined
              ? { textAnswer: input.textAnswer }
              : {}),
            ...(input.numericAnswer !== undefined
              ? { numericAnswer: input.numericAnswer }
              : {}),
            ...(input.scratchpad !== undefined
              ? { scratchpad: input.scratchpad }
              : {}),
            ...(input.isFlagged !== undefined
              ? { isFlagged: input.isFlagged }
              : {}),
            ...(isAnswered ? { isAnswered: true, answeredAt: now } : {}),
          },
        }),
        ctx.db.assessmentAttempt.update({
          where: { id: input.attemptId },
          data: { lastAutosaveAt: now },
        }),
      ]);

      return { savedAt: now, isAnswered: response.isAnswered };
    }),

  /** "Marked for Review" toggle in the question header. */
  toggleFlag: studentProcedure
    .input(
      z.object({
        attemptId: z.string(),
        questionId: z.string(),
        flagged: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireOpenAttempt(ctx.db, input.attemptId, ctx.studentId);

      return ctx.db.questionResponse.upsert({
        where: {
          attemptId_questionId: {
            attemptId: input.attemptId,
            questionId: input.questionId,
          },
        },
        create: {
          attemptId: input.attemptId,
          questionId: input.questionId,
          isFlagged: input.flagged,
        },
        update: { isFlagged: input.flagged },
        select: { questionId: true, isFlagged: true },
      });
    }),

  /** "Clear Choice" — wipes the saved answer but keeps the scratchpad. */
  clearResponse: studentProcedure
    .input(z.object({ attemptId: z.string(), questionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await requireOpenAttempt(ctx.db, input.attemptId, ctx.studentId);

      await ctx.db.questionResponse.updateMany({
        where: { attemptId: input.attemptId, questionId: input.questionId },
        data: {
          selectedOptionIds: [],
          textAnswer: null,
          numericAnswer: null,
          isAnswered: false,
          answeredAt: null,
        },
      });
      return { ok: true };
    }),

  /** Attaches a calculation sheet or lab diagram to a response. */
  attachToResponse: studentProcedure
    .input(
      z.object({
        attemptId: z.string(),
        questionId: z.string(),
        fileId: z.string(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const attempt = await requireOpenAttempt(
        ctx.db,
        input.attemptId,
        ctx.studentId,
      );

      const assessment = await ctx.db.assessment.findUniqueOrThrow({
        where: { id: attempt.assessmentId },
        select: { allowAttachments: true },
      });
      if (!assessment.allowAttachments) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This assessment does not accept attachments.",
        });
      }

      const response = await ctx.db.questionResponse.upsert({
        where: {
          attemptId_questionId: {
            attemptId: input.attemptId,
            questionId: input.questionId,
          },
        },
        create: { attemptId: input.attemptId, questionId: input.questionId },
        update: {},
        select: { id: true },
      });

      return ctx.db.responseAttachment.create({
        data: { responseId: response.id, fileId: input.fileId },
        include: { file: true },
      });
    }),

  /** Logs a lockdown/proctor signal such as a tab switch. */
  recordProctorEvent: studentProcedure
    .input(
      z.object({
        attemptId: z.string(),
        type: z.enum([
          "TAB_SWITCH",
          "WINDOW_BLUR",
          "FULLSCREEN_EXIT",
          "PASTE",
          "HELP_PING",
          "RECONNECT",
        ]),
        detail: z.string().max(500).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const attempt = await ctx.db.assessmentAttempt.findFirst({
        where: { id: input.attemptId, studentId: ctx.studentId },
        select: { id: true, assessment: { select: { sectionId: true } } },
      });
      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Attempt not found.",
        });
      }

      const event = await ctx.db.proctorEvent.create({
        data: {
          attemptId: input.attemptId,
          type: input.type,
          detail: input.detail,
        },
      });

      // Help pings go straight to the proctoring teacher.
      if (input.type === "HELP_PING") {
        const section = await ctx.db.section.findUnique({
          where: { id: attempt.assessment.sectionId },
          select: { teacher: { select: { userId: true } } },
        });
        if (section) {
          await ctx.db.notification.create({
            data: {
              userId: section.teacher.userId,
              type: "SYSTEM",
              title: "A student requested help during an assessment",
              body: input.detail ?? "Technical assistance requested.",
              linkUrl: `/assessments/attempts/${input.attemptId}`,
            },
          });
        }
      }

      return event;
    }),

  /**
   * Submits the attempt: auto-scores objective questions, leaves written
   * responses for the teacher, and posts to the gradebook when the assessment
   * is linked to an assignment and needs no manual marking.
   */
  submitAttempt: studentProcedure
    .input(z.object({ attemptId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const attempt = await ctx.db.assessmentAttempt.findFirst({
        where: { id: input.attemptId, studentId: ctx.studentId },
        select: {
          id: true,
          status: true,
          expiresAt: true,
          assessment: {
            select: {
              id: true,
              sectionId: true,
              assignmentId: true,
              totalPoints: true,
              questions: {
                select: {
                  id: true,
                  type: true,
                  points: true,
                  answerKey: true,
                  tolerance: true,
                  options: { select: { id: true, isCorrect: true } },
                },
              },
            },
          },
          responses: {
            select: {
              id: true,
              questionId: true,
              selectedOptionIds: true,
              textAnswer: true,
              numericAnswer: true,
            },
          },
        },
      });

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Attempt not found.",
        });
      }
      if (attempt.status !== "IN_PROGRESS") {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This attempt has already been submitted.",
        });
      }

      const responsesByQuestion = new Map(
        attempt.responses.map((r) => [r.questionId, r]),
      );

      let autoScore = 0;
      let needsManualMarking = false;
      const updates: Array<{ id: string; isCorrect: boolean; points: number }> =
        [];

      for (const question of attempt.assessment.questions) {
        const response = responsesByQuestion.get(question.id);
        if (!AUTO_SCORED.includes(question.type)) {
          if (response) needsManualMarking = true;
          continue;
        }
        if (!response) continue;

        let correct = false;
        if (question.type === "NUMERIC") {
          const expected = Number(question.answerKey);
          const tolerance = question.tolerance ?? 0;
          correct =
            response.numericAnswer !== null &&
            !Number.isNaN(expected) &&
            Math.abs((response.numericAnswer ?? 0) - expected) <= tolerance;
        } else {
          const correctIds = question.options
            .filter((o) => o.isCorrect)
            .map((o) => o.id)
            .sort();
          const givenIds = [...response.selectedOptionIds].sort();
          correct =
            correctIds.length > 0 &&
            correctIds.length === givenIds.length &&
            correctIds.every((id, index) => id === givenIds[index]);
        }

        const points = correct ? question.points : 0;
        autoScore += points;
        updates.push({ id: response.id, isCorrect: correct, points });
      }

      const now = new Date();
      const totalScore = round(autoScore, 2);

      await ctx.db.$transaction([
        ...updates.map((update) =>
          ctx.db.questionResponse.update({
            where: { id: update.id },
            data: { isCorrect: update.isCorrect, pointsAwarded: update.points },
          }),
        ),
        ctx.db.assessmentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: needsManualMarking ? "SUBMITTED" : "GRADED",
            submittedAt: now,
            autoScore: totalScore,
            totalScore: needsManualMarking ? null : totalScore,
          },
        }),
      ]);

      if (attempt.assessment.assignmentId) {
        await postAttemptToGradebook(
          ctx.db,
          attempt.assessment.assignmentId,
          ctx.studentId,
          totalScore,
          needsManualMarking,
        );
      }

      return {
        autoScore: totalScore,
        totalPoints: attempt.assessment.totalPoints,
        awaitingManualMarking: needsManualMarking,
      };
    }),

  /** Post-release review: answers, correctness and explanations. */
  reviewAttempt: studentProcedure
    .input(z.object({ attemptId: z.string() }))
    .query(async ({ ctx, input }) => {
      const attempt = await ctx.db.assessmentAttempt.findFirst({
        where: {
          id: input.attemptId,
          studentId: ctx.studentId,
          status: { in: ["GRADED", "SUBMITTED"] },
        },
        select: {
          id: true,
          status: true,
          totalScore: true,
          autoScore: true,
          submittedAt: true,
          assessment: {
            select: {
              title: true,
              totalPoints: true,
              questions: {
                orderBy: { order: "asc" },
                select: {
                  id: true,
                  order: true,
                  type: true,
                  prompt: true,
                  points: true,
                  explanation: true,
                  options: {
                    orderBy: { order: "asc" },
                    select: {
                      id: true,
                      label: true,
                      text: true,
                      description: true,
                      isCorrect: true,
                    },
                  },
                },
              },
            },
          },
          responses: {
            select: {
              questionId: true,
              selectedOptionIds: true,
              textAnswer: true,
              numericAnswer: true,
              isCorrect: true,
              pointsAwarded: true,
              graderComment: true,
            },
          },
        },
      });

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No completed attempt to review.",
        });
      }
      // Correct answers stay hidden until the attempt is fully graded.
      if (attempt.status !== "GRADED") {
        return {
          ...attempt,
          assessment: {
            ...attempt.assessment,
            questions: attempt.assessment.questions.map((q) => ({
              ...q,
              explanation: null,
              options: q.options.map(
                ({ isCorrect: _drop, ...option }) => option,
              ),
            })),
          },
        };
      }
      return attempt;
    }),

  // --- Unit questions (30 seconds each, auto-scored, after a unit) ---------

  /** The "Unit Questions" of each unit in a course, with the caller's best score. */
  unitQuizzes: studentProcedure
    .input(z.object({ courseId: z.string() }))
    .query(async ({ ctx, input }) => {
      const quizzes = await ctx.db.assessment.findMany({
        where: {
          unitId: { not: null },
          assignmentId: null,
          publishedAt: { not: null },
          unit: { courseId: input.courseId },
          section: {
            enrollments: {
              some: { studentId: ctx.studentId, status: "ACTIVE" },
            },
          },
        },
        orderBy: { unit: { order: "asc" } },
        select: {
          id: true,
          unitId: true,
          title: true,
          totalPoints: true,
          maxAttempts: true,
          _count: { select: { questions: true } },
          attempts: {
            where: { studentId: ctx.studentId, status: "GRADED" },
            select: { totalScore: true },
          },
        },
      });

      return quizzes.map(({ attempts, _count, ...quiz }) => ({
        ...quiz,
        questionCount: _count.questions,
        attemptsUsed: attempts.length,
        bestScore:
          attempts.length > 0
            ? Math.max(...attempts.map((a) => a.totalScore ?? 0))
            : null,
      }));
    }),

  /**
   * One unit's questions for the student, answered one at a time against a
   * per-question clock (see openUnitQuestion / answerUnitQuestion).
   *
   * Before a try is finished only the open question is sent, without its
   * answer. Once the student has finished a try, the review of that try
   * includes the correct choices and each question's rationale.
   */
  unitQuiz: studentProcedure
    .input(z.object({ assessmentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const quiz = await ctx.db.assessment.findFirst({
        where: {
          id: input.assessmentId,
          unitId: { not: null },
          assignmentId: null,
          publishedAt: { not: null },
        },
        select: {
          id: true,
          sectionId: true,
          title: true,
          instructions: true,
          totalPoints: true,
          maxAttempts: true,
          unit: {
            select: {
              id: true,
              order: true,
              title: true,
              course: { select: { id: true, name: true } },
              lessons: {
                where: { isPublished: true },
                orderBy: { order: "asc" },
                select: { id: true, order: true, title: true },
              },
            },
          },
          questions: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              order: true,
              prompt: true,
              points: true,
              explanation: true,
              options: {
                orderBy: { order: "asc" },
                select: { id: true, label: true, text: true, isCorrect: true },
              },
            },
          },
          attempts: {
            where: { studentId: ctx.studentId },
            orderBy: { attempt: "desc" },
            select: FOCUS_ATTEMPT_SELECT,
          },
        },
      });
      if (!quiz?.unit) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Quiz not found." });
      }
      await assertEnrolled(ctx.db, ctx.session.user, quiz.sectionId);

      const { attempts, unit, questions, ...rest } = quiz;
      const graded = attempts.filter((a) => a.status === "GRADED");

      // Finishing the questions opens the unit's activity.
      const opened =
        graded.length > 0
          ? await ensureUnitActivity(ctx.db, quiz.sectionId, unit)
          : null;
      const handedIn = opened
        ? await ctx.db.submission.findFirst({
            where: { assignmentId: opened.id, studentId: ctx.studentId },
            orderBy: { attempt: "desc" },
            select: {
              status: true,
              grade: { select: { status: true, score: true } },
            },
          })
        : null;
      const activity = opened
        ? {
            id: opened.id,
            title: opened.title.replace(/^🧩 Unit \d+ Activity: /u, ""),
            state:
              handedIn?.grade?.status === "RELEASED"
                ? ("CHECKED" as const)
                : handedIn?.status === "SUBMITTED" ||
                    handedIn?.status === "GRADED"
                  ? ("SUBMITTED" as const)
                  : ("TODO" as const),
            score:
              handedIn?.grade?.status === "RELEASED"
                ? handedIn.grade.score
                : null,
            points: UNIT_ACTIVITY_POINTS,
          }
        : null;

      const state = focusState(
        questions,
        attempts,
        quiz.maxAttempts,
        QUESTION_SECONDS,
      );
      return {
        ...rest,
        unit,
        activity,
        ...state,
        latest:
          state.latest && graded[0]
            ? {
                ...state.latest,
                // Stars: one per question answered correctly, each once.
                newStars: (() => {
                  const before = new Set(
                    graded
                      .slice(1)
                      .flatMap((a) => a.responses)
                      .filter((r) => r.isCorrect)
                      .map((r) => r.questionId),
                  );
                  return graded[0].responses.filter(
                    (r) => r.isCorrect && !before.has(r.questionId),
                  ).length;
                })(),
                totalStars: new Set(
                  graded
                    .flatMap((a) => a.responses)
                    .filter((r) => r.isCorrect)
                    .map((r) => r.questionId),
                ).size,
              }
            : null,
      };
    }),

  /**
   * The course Reviewer or Exam of the student's class in a course, made the
   * first time it is opened. Null when the course has none. Taken like the
   * Unit Questions: one question at a time.
   */
  exam: studentProcedure
    .input(
      z.object({
        courseId: z.string(),
        kind: z.enum(["reviewer", "exam"]).default("reviewer"),
      }),
    )
    .query(async ({ ctx, input }) => {
      const enrollment = await ctx.db.enrollment.findFirst({
        where: {
          studentId: ctx.studentId,
          status: "ACTIVE",
          section: { courseId: input.courseId },
        },
        orderBy: { enrolledAt: "desc" },
        select: {
          section: {
            select: {
              id: true,
              courseId: true,
              course: { select: { id: true, name: true, code: true } },
            },
          },
        },
      });
      if (!enrollment) return null;
      const { section } = enrollment;
      const examId = await ensureExam(
        ctx.db,
        { id: section.id, courseCode: section.course.code },
        input.kind,
      );
      if (!examId) return null;
      // An Exam whose 50 minutes are up is submitted with what was saved.
      if (input.kind === "exam") {
        const late = await ctx.db.assessmentAttempt.findMany({
          where: {
            assessmentId: examId,
            studentId: ctx.studentId,
            status: "IN_PROGRESS",
            expiresAt: {
              lt: new Date(Date.now() - EXAM_GRACE_SECONDS * 1000),
            },
          },
          select: { id: true },
        });
        for (const attempt of late) await finishExamAttempt(ctx.db, attempt.id);
      }

      const exam = await ctx.db.assessment.findUniqueOrThrow({
        where: { id: examId },
        select: {
          id: true,
          publishedAt: true,
          title: true,
          instructions: true,
          totalPoints: true,
          maxAttempts: true,
          questions: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              order: true,
              prompt: true,
              helperText: true,
              points: true,
              explanation: true,
              options: {
                orderBy: { order: "asc" },
                select: { id: true, label: true, text: true, isCorrect: true },
              },
            },
          },
          attempts: {
            where: { studentId: ctx.studentId },
            orderBy: { attempt: "desc" },
            select: FOCUS_ATTEMPT_SELECT,
          },
        },
      });
      const { questions: canonical, attempts, ...rest } = exam;
      // Sample students (LRN 999…) can always take the Exam, again and again.
      const sample =
        input.kind === "exam" && (await isSampleStudent(ctx.db, ctx.studentId));
      const maxAttempts = sample ? SAMPLE_EXAM_TRIES : exam.maxAttempts;
      // Each student's try has its own question and choice order.
      const tryId = (
        attempts.find((a) => a.status === "IN_PROGRESS") ??
        attempts.find((a) => a.status === "GRADED")
      )?.id;
      const questions = tryId ? personalizeExam(canonical, tryId) : canonical;
      // The running Exam try: every question (no answers), what is saved so
      // far, and the time left on the whole test.
      const runningTry = attempts.find((a) => a.status === "IN_PROGRESS");
      const examRun =
        input.kind === "exam" && runningTry
          ? {
              attemptId: runningTry.id,
              questions: questions.map((q) => ({
                id: q.id,
                prompt: q.prompt,
                options: q.options.map(({ id, label, text }) => ({
                  id,
                  label,
                  text,
                })),
              })),
              answers: Object.fromEntries(
                runningTry.responses
                  .filter((r) => r.selectedOptionIds[0])
                  .map((r) => [r.questionId, r.selectedOptionIds[0]!]),
              ),
              secondsLeft: runningTry.expiresAt
                ? Math.max(
                    0,
                    Math.floor(
                      (runningTry.expiresAt.getTime() - Date.now()) / 1000,
                    ),
                  )
                : EXAM_MINUTES * 60,
              minutes: EXAM_MINUTES,
              focusLosses: runningTry._count.proctorEvents,
              maxLeaves: EXAM_MAX_LEAVES,
            }
          : null;
      const state = focusState(
        questions,
        attempts,
        maxAttempts,
        EXAM_SETS[input.kind].seconds,
      );
      return {
        ...rest,
        course: section.course,
        kind: input.kind,
        examRun,
        // Always the current wording (older rows saved an earlier time limit).
        instructions: EXAM_SETS[input.kind].instructions,
        maxAttempts,
        sample,
        // An Exam is closed until the teacher opens it.
        open: exam.publishedAt !== null || sample,
        ...state,
        // The Exam never shows its answers to students, not even after it is
        // submitted: only the score.
        questions: input.kind === "exam" ? [] : state.questions,
        latest:
          input.kind === "exam" && state.latest
            ? { ...state.latest, responses: [] }
            : state.latest,
      };
    }),

  /**
   * Starts a try at a unit's questions, or returns the one already running.
   * Starting does not open a question; the student does that when ready.
   */
  startUnitQuiz: studentProcedure
    .input(z.object({ assessmentId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Sample students (LRN 999…) can take a closed Exam, again and again.
      const sample =
        examKindOfId(input.assessmentId) === "exam" &&
        (await isSampleStudent(ctx.db, ctx.studentId));
      const quiz = await ctx.db.assessment.findFirst({
        where: {
          id: input.assessmentId,
          ...FOCUS_SETS,
          ...(sample ? {} : { publishedAt: { not: null } }),
        },
        select: {
          id: true,
          sectionId: true,
          maxAttempts: true,
          _count: { select: { questions: true } },
          attempts: {
            where: { studentId: ctx.studentId },
            select: { id: true, status: true },
          },
        },
      });
      if (!quiz) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message:
            examKindOfId(input.assessmentId) === "exam"
              ? "The Exam is not open yet. Your teacher will open it."
              : "Quiz not found.",
        });
      }
      await assertEnrolled(ctx.db, ctx.session.user, quiz.sectionId);

      const running = quiz.attempts.find((a) => a.status === "IN_PROGRESS");
      if (running) return { attemptId: running.id };
      const maxAttempts = sample ? SAMPLE_EXAM_TRIES : quiz.maxAttempts;
      if (quiz.attempts.length >= maxAttempts) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You have used all your tries for these questions.",
        });
      }

      const attempt = await ctx.db.assessmentAttempt.create({
        data: {
          assessmentId: quiz.id,
          studentId: ctx.studentId,
          attempt: quiz.attempts.length + 1,
          status: "IN_PROGRESS",
          // The Exam: one clock for the whole test.
          expiresAt:
            examKindOfId(quiz.id) === "exam"
              ? new Date(Date.now() + EXAM_MINUTES * 60 * 1000)
              : null,
        },
        select: { id: true },
      });
      return { attemptId: attempt.id };
    }),

  /**
   * Opens the next unanswered question and starts its clock. Opening the
   * question that is already open keeps its original start time, so
   * reloading the page never resets the clock. The next question opens only
   * once the answered one's time is up, even if it was answered early.
   */
  openUnitQuestion: studentProcedure
    .input(z.object({ attemptId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const attempt = await runningUnitAttempt(
        ctx.db,
        ctx.studentId,
        input.attemptId,
      );
      if (examKindOfId(attempt.assessment.id) === "exam") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "The Exam is answered on its own page.",
        });
      }
      if (!attempt.lastAutosaveAt) {
        const wait = attempt.nextQuestionAt
          ? attempt.nextQuestionAt.getTime() - Date.now()
          : 0;
        if (wait > 1000) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: `The next question opens in ${Math.ceil(wait / 1000)} seconds, when this question's time is up.`,
          });
        }
        await ctx.db.assessmentAttempt.update({
          where: { id: attempt.id },
          data: { lastAutosaveAt: new Date(), nextQuestionAt: null },
        });
      }
      return { ok: true };
    }),

  /**
   * Records the answer to the open question and returns whether it was
   * right, the correct choice and the rationale. An answer that arrives after
   * the question's time is up (or no answer at all) scores zero. Answering
   * the last question finishes the try.
   */
  answerUnitQuestion: studentProcedure
    .input(
      z.object({
        attemptId: z.string(),
        questionId: z.string(),
        optionId: z.string().nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const attempt = await runningUnitAttempt(
        ctx.db,
        ctx.studentId,
        input.attemptId,
      );
      if (examKindOfId(attempt.assessment.id) === "exam") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "The Exam is answered on its own page.",
        });
      }
      const openedAt = attempt.lastAutosaveAt;
      if (!openedAt) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Open the question before answering it.",
        });
      }
      // A Reviewer's questions in this student's own order.
      const questions = isExamId(attempt.assessment.id)
        ? personalizeExam(attempt.assessment.questions, attempt.id)
        : attempt.assessment.questions;
      const answered = new Set(attempt.responses.map((r) => r.questionId));
      const index = questions.findIndex((q) => !answered.has(q.id));
      const question = questions[index];
      if (question?.id !== input.questionId) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "That question has already been answered.",
        });
      }

      const now = new Date();
      const seconds = secondsFor(attempt.assessment.id);
      const timedOut =
        now.getTime() - openedAt.getTime() > (seconds + GRACE_SECONDS) * 1000;
      const option =
        !timedOut && input.optionId
          ? question.options.find((o) => o.id === input.optionId)
          : undefined;
      if (input.optionId && !timedOut && !option) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "That answer does not belong to this question.",
        });
      }
      const isCorrect = option?.isCorrect ?? false;
      const points = isCorrect ? question.points : 0;
      const finished = index === questions.length - 1;

      const earned =
        attempt.responses.reduce((sum, r) => sum + (r.pointsAwarded ?? 0), 0) +
        points;
      await ctx.db.$transaction([
        ctx.db.questionResponse.create({
          data: {
            attemptId: attempt.id,
            questionId: question.id,
            selectedOptionIds: option ? [option.id] : [],
            isAnswered: Boolean(option),
            isCorrect,
            pointsAwarded: points,
            answeredAt: now,
          },
        }),
        ctx.db.assessmentAttempt.update({
          where: { id: attempt.id },
          data: finished
            ? {
                lastAutosaveAt: null,
                status: "GRADED",
                submittedAt: now,
                autoScore: round(earned, 2),
                totalScore: round(earned, 2),
              }
            : {
                lastAutosaveAt: null,
                // Reviewer and Exam: the next question opens at once.
                nextQuestionAt: isExamId(attempt.assessment.id)
                  ? null
                  : new Date(openedAt.getTime() + seconds * 1000),
              },
        }),
      ]);

      const correct = question.options.find((o) => o.isCorrect);
      return {
        isCorrect,
        timedOut: timedOut || !input.optionId,
        chosen: option ? { label: option.label, text: option.text } : null,
        correct: correct ? { label: correct.label, text: correct.text } : null,
        explanation: question.explanation,
        finished,
        score: round(earned, 2),
        totalPoints: attempt.assessment.totalPoints,
      };
    }),

  /**
   * Saves (or clears) the student's answer to one Exam question. Answers can
   * be changed until the try is submitted or the time is up.
   */
  saveExamAnswer: studentProcedure
    .input(
      z.object({
        attemptId: z.string(),
        questionId: z.string(),
        optionId: z.string().nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const attempt = await runningExamAttempt(
        ctx.db,
        ctx.studentId,
        input.attemptId,
      );
      const question = await ctx.db.question.findFirst({
        where: { id: input.questionId, assessmentId: attempt.assessmentId },
        select: { id: true, options: { select: { id: true } } },
      });
      if (
        !question ||
        (input.optionId &&
          !question.options.some((o) => o.id === input.optionId))
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "That answer does not belong to this Exam.",
        });
      }
      const selectedOptionIds = input.optionId ? [input.optionId] : [];
      await ctx.db.questionResponse.upsert({
        where: {
          attemptId_questionId: {
            attemptId: attempt.id,
            questionId: question.id,
          },
        },
        create: {
          attemptId: attempt.id,
          questionId: question.id,
          selectedOptionIds,
          isAnswered: Boolean(input.optionId),
          answeredAt: new Date(),
        },
        update: {
          selectedOptionIds,
          isAnswered: Boolean(input.optionId),
          answeredAt: new Date(),
        },
      });
      return { ok: true };
    }),

  /** Submits the whole Exam try: every saved answer is checked at once. */
  submitExam: studentProcedure
    .input(z.object({ attemptId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const attempt = await ctx.db.assessmentAttempt.findFirst({
        where: {
          id: input.attemptId,
          studentId: ctx.studentId,
          assessment: { id: { startsWith: EXAM_SETS.exam.prefix } },
        },
        select: { id: true, status: true, totalScore: true },
      });
      if (!attempt) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Try not found." });
      }
      if (attempt.status !== "IN_PROGRESS") {
        return { score: attempt.totalScore ?? 0 };
      }
      return finishExamAttempt(ctx.db, attempt.id);
    }),

  /** Logs the student leaving the quiz screen (another tab or window). */
  reportUnitQuizFocusLoss: studentProcedure
    .input(z.object({ attemptId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const attempt = await runningUnitAttempt(
        ctx.db,
        ctx.studentId,
        input.attemptId,
      );
      await ctx.db.proctorEvent.create({
        data: { attemptId: attempt.id, type: "TAB_SWITCH" },
      });
      return { ok: true };
    }),

  /**
   * Logs the student leaving the Exam screen (another app or tab, or
   * minimizing). On the EXAM_MAX_LEAVES-th time the Exam is submitted.
   */
  reportExamLeave: studentProcedure
    .input(z.object({ attemptId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const attempt = await runningExamAttempt(
        ctx.db,
        ctx.studentId,
        input.attemptId,
      );
      await ctx.db.proctorEvent.create({
        data: { attemptId: attempt.id, type: "TAB_SWITCH" },
      });
      const leaves = await ctx.db.proctorEvent.count({
        where: { attemptId: attempt.id, type: "TAB_SWITCH" },
      });
      const submitted = leaves >= EXAM_MAX_LEAVES;
      if (submitted) await finishExamAttempt(ctx.db, attempt.id);
      return { leaves, max: EXAM_MAX_LEAVES, submitted };
    }),

  // --- Teacher side ---------------------------------------------------------

  /**
   * The course Exam of each of the teacher's sections: whether it is open
   * and how many students have taken it. Null when the course has no Exam.
   */
  examStatus: teacherProcedure
    .input(z.object({ sectionIds: z.array(z.string()).max(50) }))
    .query(async ({ ctx, input }) => {
      const status = [];
      for (const sectionId of input.sectionIds) {
        await assertTeachesSection(ctx.db, ctx.session.user, sectionId);
        const section = await ctx.db.section.findUniqueOrThrow({
          where: { id: sectionId },
          select: { course: { select: { code: true } } },
        });
        const id = await ensureExam(
          ctx.db,
          { id: sectionId, courseCode: section.course.code },
          "exam",
        );
        if (!id) continue;
        const exam = await ctx.db.assessment.findUniqueOrThrow({
          where: { id },
          select: {
            publishedAt: true,
            attempts: { select: { status: true } },
          },
        });
        status.push({
          sectionId,
          open: exam.publishedAt !== null,
          finished: exam.attempts.filter((a) => a.status === "GRADED").length,
          taking: exam.attempts.filter((a) => a.status === "IN_PROGRESS")
            .length,
        });
      }
      return status;
    }),

  /** Opens or closes a section's course Exam for its students. */
  setExamOpen: teacherProcedure
    .input(z.object({ sectionId: z.string(), open: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const section = await ctx.db.section.findUniqueOrThrow({
        where: { id: input.sectionId },
        select: { course: { select: { code: true } } },
      });
      const id = await ensureExam(
        ctx.db,
        { id: input.sectionId, courseCode: section.course.code },
        "exam",
      );
      if (!id) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "This course has no Exam.",
        });
      }
      await ctx.db.assessment.update({
        where: { id },
        data: { publishedAt: input.open ? new Date() : null },
      });
      return { open: input.open };
    }),

  create: teacherProcedure
    .input(
      z.object({
        sectionId: z.string(),
        unitId: z.string().optional(),
        assignmentId: z.string().optional(),
        title: z.string().min(1).max(200),
        instructions: z.string().max(10_000).optional(),
        standards: z.string().max(500).optional(),
        timeLimitMinutes: z.number().int().min(1).max(600).optional(),
        maxAttempts: z.number().int().min(1).max(10).default(1),
        opensAt: z.date().optional(),
        closesAt: z.date().optional(),
        shuffleQuestions: z.boolean().default(false),
        allowScratchpad: z.boolean().default(true),
        allowAttachments: z.boolean().default(false),
        lockdownEnabled: z.boolean().default(false),
        questions: z
          .array(
            z.object({
              type: z.enum([
                "MULTIPLE_CHOICE",
                "MULTI_SELECT",
                "TRUE_FALSE",
                "SHORT_ANSWER",
                "FREE_RESPONSE",
                "NUMERIC",
              ]),
              prompt: z.string().min(1).max(5000),
              helperText: z.string().max(2000).optional(),
              points: z.number().min(0).max(100).default(1),
              explanation: z.string().max(5000).optional(),
              answerKey: z.string().max(2000).optional(),
              tolerance: z.number().min(0).optional(),
              options: z
                .array(
                  z.object({
                    label: z.string().min(1).max(10),
                    text: z.string().min(1).max(2000),
                    description: z.string().max(2000).optional(),
                    isCorrect: z.boolean().default(false),
                  }),
                )
                .default([]),
            }),
          )
          .default([]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertTeachesSection(ctx.db, ctx.session.user, input.sectionId);
      const { questions, ...assessment } = input;

      for (const [index, question] of questions.entries()) {
        const needsOptions = [
          "MULTIPLE_CHOICE",
          "MULTI_SELECT",
          "TRUE_FALSE",
        ].includes(question.type);
        if (needsOptions && !question.options.some((o) => o.isCorrect)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Question ${index + 1} has no correct answer marked.`,
          });
        }
      }

      const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);

      return ctx.db.assessment.create({
        data: {
          ...assessment,
          totalPoints,
          questions: {
            create: questions.map((question, index) => ({
              order: index + 1,
              type: question.type,
              prompt: question.prompt,
              helperText: question.helperText,
              points: question.points,
              explanation: question.explanation,
              answerKey: question.answerKey,
              tolerance: question.tolerance,
              options: {
                create: question.options.map((option, optionIndex) => ({
                  ...option,
                  order: optionIndex,
                })),
              },
            })),
          },
        },
        include: { questions: { include: { options: true } } },
      });
    }),

  publish: teacherProcedure
    .input(z.object({ assessmentId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const assessment = await ctx.db.assessment.findUnique({
        where: { id: input.assessmentId },
        select: { sectionId: true, _count: { select: { questions: true } } },
      });
      if (!assessment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Assessment not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        assessment.sectionId,
      );
      if (assessment._count.questions === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Add at least one question before publishing.",
        });
      }

      return ctx.db.assessment.update({
        where: { id: input.assessmentId },
        data: { publishedAt: new Date() },
      });
    }),

  /** Live proctor view: who is in progress, their pace and any flags raised. */
  monitor: teacherProcedure
    .input(z.object({ assessmentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const assessment = await ctx.db.assessment.findUnique({
        where: { id: input.assessmentId },
        select: { sectionId: true, totalPoints: true },
      });
      if (!assessment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Assessment not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        assessment.sectionId,
      );

      const attempts = await ctx.db.assessmentAttempt.findMany({
        where: { assessmentId: input.assessmentId },
        orderBy: { startedAt: "asc" },
        select: {
          id: true,
          status: true,
          startedAt: true,
          submittedAt: true,
          expiresAt: true,
          lastAutosaveAt: true,
          totalScore: true,
          student: {
            select: {
              id: true,
              studentNumber: true,
              user: { select: { name: true, image: true } },
            },
          },
          _count: { select: { responses: true, proctorEvents: true } },
          proctorEvents: {
            orderBy: { occurredAt: "desc" },
            take: 5,
            select: { type: true, detail: true, occurredAt: true },
          },
        },
      });

      return {
        totalPoints: assessment.totalPoints,
        inProgress: attempts.filter((a) => a.status === "IN_PROGRESS").length,
        submitted: attempts.filter((a) => a.status !== "IN_PROGRESS").length,
        attempts,
      };
    }),

  /** Marks a written response and finalises the attempt once nothing is left. */
  gradeResponse: teacherProcedure
    .input(
      z.object({
        attemptId: z.string(),
        questionId: z.string(),
        points: z.number().min(0),
        comment: z.string().max(5000).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const attempt = await ctx.db.assessmentAttempt.findUnique({
        where: { id: input.attemptId },
        select: {
          id: true,
          studentId: true,
          assessment: {
            select: { id: true, sectionId: true, assignmentId: true },
          },
        },
      });
      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Attempt not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        attempt.assessment.sectionId,
      );

      const question = await ctx.db.question.findFirst({
        where: { id: input.questionId, assessmentId: attempt.assessment.id },
        select: { points: true },
      });
      if (!question) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Unknown question.",
        });
      }
      if (input.points > question.points) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Maximum for this question is ${question.points} points.`,
        });
      }

      await ctx.db.questionResponse.update({
        where: {
          attemptId_questionId: {
            attemptId: input.attemptId,
            questionId: input.questionId,
          },
        },
        data: { pointsAwarded: input.points, graderComment: input.comment },
      });

      // Finalise when every answered question carries a score.
      const outstanding = await ctx.db.questionResponse.count({
        where: {
          attemptId: input.attemptId,
          isAnswered: true,
          pointsAwarded: null,
        },
      });

      if (outstanding === 0) {
        const scored = await ctx.db.questionResponse.aggregate({
          where: { attemptId: input.attemptId },
          _sum: { pointsAwarded: true },
        });
        const total = round(scored._sum.pointsAwarded ?? 0, 2);

        await ctx.db.assessmentAttempt.update({
          where: { id: input.attemptId },
          data: { status: "GRADED", totalScore: total, manualScore: total },
        });

        if (attempt.assessment.assignmentId) {
          await postAttemptToGradebook(
            ctx.db,
            attempt.assessment.assignmentId,
            attempt.studentId,
            total,
            false,
          );
        }
      }

      return { finalised: outstanding === 0 };
    }),

  /** Per-question difficulty, for spotting misunderstood concepts. */
  itemAnalysis: teacherProcedure
    .input(z.object({ assessmentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const assessment = await ctx.db.assessment.findUnique({
        where: { id: input.assessmentId },
        select: {
          sectionId: true,
          questions: {
            orderBy: { order: "asc" },
            select: { id: true, order: true, prompt: true, points: true },
          },
        },
      });
      if (!assessment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Assessment not found.",
        });
      }
      await assertTeachesSection(
        ctx.db,
        ctx.session.user,
        assessment.sectionId,
      );

      const responses = await ctx.db.questionResponse.groupBy({
        by: ["questionId", "isCorrect"],
        where: {
          attempt: { assessmentId: input.assessmentId, status: "GRADED" },
        },
        _count: { _all: true },
      });

      return assessment.questions.map((question) => {
        const rows = responses.filter((r) => r.questionId === question.id);
        const correct = rows
          .filter((r) => r.isCorrect === true)
          .reduce((sum, r) => sum + r._count._all, 0);
        const answered = rows.reduce((sum, r) => sum + r._count._all, 0);
        return {
          ...question,
          answered,
          correct,
          percentCorrect:
            answered > 0 ? Math.round((correct / answered) * 100) : null,
        };
      });
    }),
});

/** Loads an attempt that is still open, expiring it if the clock has run out. */
async function requireOpenAttempt(
  db: PrismaClient,
  attemptId: string,
  studentId: string,
) {
  const attempt = await db.assessmentAttempt.findFirst({
    where: { id: attemptId, studentId },
    select: { id: true, status: true, expiresAt: true, assessmentId: true },
  });
  if (!attempt) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Attempt not found." });
  }
  if (attempt.status !== "IN_PROGRESS") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "This attempt is no longer open.",
    });
  }
  if (attempt.expiresAt && new Date() > attempt.expiresAt) {
    await db.assessmentAttempt.update({
      where: { id: attempt.id },
      data: { status: "EXPIRED" },
    });
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Time is up for this attempt.",
    });
  }
  return attempt;
}

/** Mirrors an assessment score onto its assignment so it lands in the gradebook. */
async function postAttemptToGradebook(
  db: PrismaClient,
  assignmentId: string,
  studentId: string,
  score: number,
  pending: boolean,
) {
  const assignment = await db.assignment.findUnique({
    where: { id: assignmentId },
    select: { id: true, sectionId: true, pointsPossible: true, title: true },
  });
  if (!assignment) return;

  const submission = await db.submission.upsert({
    where: {
      assignmentId_studentId_attempt: { assignmentId, studentId, attempt: 1 },
    },
    create: {
      assignmentId,
      studentId,
      status: pending ? "SUBMITTED" : "GRADED",
      timeliness: "ON_TIME",
      submittedAt: new Date(),
    },
    update: { status: pending ? "SUBMITTED" : "GRADED" },
    select: { id: true },
  });

  const percent =
    assignment.pointsPossible > 0
      ? (score / assignment.pointsPossible) * 100
      : 0;
  const now = new Date();

  await db.grade.upsert({
    where: { submissionId: submission.id },
    create: {
      submissionId: submission.id,
      status: pending ? "PENDING" : "RELEASED",
      score: pending ? null : score,
      letter: pending ? null : letterFor(percent),
      gradedAt: pending ? null : now,
      releasedAt: pending ? null : now,
    },
    update: {
      status: pending ? "PENDING" : "RELEASED",
      score: pending ? null : score,
      letter: pending ? null : letterFor(percent),
      gradedAt: pending ? null : now,
      releasedAt: pending ? null : now,
    },
  });

  if (!pending) {
    await refreshEnrollmentGrade(
      db,
      assignment.sectionId,
      studentId,
      `Assessment: ${assignment.title}`,
    );
  }
}

/** Each unit question must be answered within this many seconds. */
const QUESTION_SECONDS = 30;
/** Allowance for network delay before a late answer stops counting. */
const GRACE_SECONDS = 5;

/** What a focus-mode screen needs from each of the student's tries. */
const FOCUS_ATTEMPT_SELECT = {
  id: true,
  attempt: true,
  status: true,
  totalScore: true,
  submittedAt: true,
  lastAutosaveAt: true,
  nextQuestionAt: true,
  expiresAt: true,
  responses: {
    select: {
      questionId: true,
      selectedOptionIds: true,
      isCorrect: true,
    },
  },
  _count: {
    select: {
      proctorEvents: { where: { type: "TAB_SWITCH" as const } },
    },
  },
} satisfies Prisma.AssessmentAttemptSelect;

type FocusAttempt = Prisma.AssessmentAttemptGetPayload<{
  select: typeof FOCUS_ATTEMPT_SELECT;
}>;
type FocusQuestion = {
  id: string;
  prompt: string;
  options: { id: string; label: string; text: string; isCorrect: boolean }[];
};

/**
 * A question set's state for the student (tries newest first): the running
 * try and its open question (without the answer), or the finished try under
 * review. All questions, with answers, only once a try is finished.
 */
function focusState<Q extends FocusQuestion>(
  questions: Q[],
  attempts: FocusAttempt[],
  maxAttempts: number,
  seconds: number,
) {
  const graded = attempts.filter((a) => a.status === "GRADED");
  const running = attempts.find((a) => a.status === "IN_PROGRESS") ?? null;

  // The question the running try is on: the first one not yet answered.
  let current = null;
  if (running) {
    const answered = new Set(running.responses.map((r) => r.questionId));
    const index = questions.findIndex((q) => !answered.has(q.id));
    const question = questions[index];
    if (question) {
      const openedAt = running.lastAutosaveAt;
      current = {
        number: index + 1,
        // Shown only once opened, so the clock is running while it's read.
        question: openedAt
          ? {
              id: question.id,
              prompt: question.prompt,
              options: question.options.map(({ isCorrect: _, ...o }) => o),
            }
          : null,
        secondsLeft: openedAt ? secondsLeft(openedAt, seconds) : seconds,
      };
    }
  }

  return {
    questionCount: questions.length,
    questionSeconds: seconds,
    triesLeft: Math.max(0, maxAttempts - attempts.length),
    bestScore:
      graded.length > 0
        ? Math.max(...graded.map((a) => a.totalScore ?? 0))
        : null,
    running: running
      ? {
          id: running.id,
          attempt: running.attempt,
          answeredCount: running.responses.length,
          score: running.responses.filter((r) => r.isCorrect).length,
          focusLosses: running._count.proctorEvents,
          current,
          // Seconds until the next question may open (0 when it can).
          nextOpensIn: running.nextQuestionAt
            ? Math.max(
                0,
                Math.ceil(
                  (running.nextQuestionAt.getTime() - Date.now()) / 1000,
                ),
              )
            : 0,
        }
      : null,
    // The finished try under review, with answers and rationales.
    latest: graded[0]
      ? {
          id: graded[0].id,
          attempt: graded[0].attempt,
          totalScore: graded[0].totalScore,
          focusLosses: graded[0]._count.proctorEvents,
          responses: graded[0].responses,
        }
      : null,
    questions: graded.length > 0 ? questions : [],
  };
}

/** Seconds each question of this assessment gets: Unit Questions or Reviewer. */
const secondsFor = (assessmentId: string) => {
  const kind = examKindOfId(assessmentId);
  return kind ? EXAM_SETS[kind].seconds : QUESTION_SECONDS;
};

/** Unit Questions or a course Reviewer: the sets taken one question at a time. */
const FOCUS_SETS = {
  assignmentId: null,
  OR: [{ unitId: { not: null } }, EXAM_WHERE],
};

/** Seconds left on a question opened at `openedAt`. */
function secondsLeft(openedAt: Date, seconds = QUESTION_SECONDS) {
  const elapsed = Math.floor((Date.now() - openedAt.getTime()) / 1000);
  return Math.max(0, seconds - elapsed);
}

/**
 * The student's running try at a unit's questions, with what scoring needs.
 * `lastAutosaveAt` holds when the open question was shown; it is null
 * between questions.
 */
async function runningUnitAttempt(
  db: PrismaClient,
  studentId: string,
  attemptId: string,
) {
  const attempt = await db.assessmentAttempt.findFirst({
    where: {
      id: attemptId,
      studentId,
      assessment: FOCUS_SETS,
    },
    select: {
      id: true,
      status: true,
      lastAutosaveAt: true,
      nextQuestionAt: true,
      responses: { select: { questionId: true, pointsAwarded: true } },
      assessment: {
        select: {
          id: true,
          totalPoints: true,
          questions: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              prompt: true,
              helperText: true,
              points: true,
              explanation: true,
              options: {
                orderBy: { order: "asc" },
                select: { id: true, label: true, text: true, isCorrect: true },
              },
            },
          },
        },
      },
    },
  });
  if (!attempt) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Try not found." });
  }
  if (attempt.status !== "IN_PROGRESS") {
    throw new TRPCError({
      code: "CONFLICT",
      message: "This try is already finished.",
    });
  }
  return attempt;
}

/** The student's running Exam try, still within its time. */
async function runningExamAttempt(
  db: PrismaClient,
  studentId: string,
  attemptId: string,
) {
  const attempt = await db.assessmentAttempt.findFirst({
    where: {
      id: attemptId,
      studentId,
      assessment: { id: { startsWith: EXAM_SETS.exam.prefix } },
    },
    select: { id: true, assessmentId: true, status: true, expiresAt: true },
  });
  if (!attempt) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Try not found." });
  }
  if (attempt.status !== "IN_PROGRESS") {
    throw new TRPCError({
      code: "CONFLICT",
      message: "This Exam is already submitted.",
    });
  }
  if (
    attempt.expiresAt &&
    Date.now() > attempt.expiresAt.getTime() + EXAM_GRACE_SECONDS * 1000
  ) {
    await finishExamAttempt(db, attempt.id);
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Time is up. Your saved answers were submitted.",
    });
  }
  return attempt;
}

/**
 * Checks every saved answer of an Exam try and finishes it. Questions with
 * no answer count as wrong. Safe to call twice.
 */
async function finishExamAttempt(db: PrismaClient, attemptId: string) {
  const attempt = await db.assessmentAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    select: {
      id: true,
      status: true,
      totalScore: true,
      responses: { select: { questionId: true, selectedOptionIds: true } },
      assessment: {
        select: {
          questions: {
            select: {
              id: true,
              points: true,
              options: { where: { isCorrect: true }, select: { id: true } },
            },
          },
        },
      },
    },
  });
  if (attempt.status !== "IN_PROGRESS") {
    return { score: attempt.totalScore ?? 0 };
  }
  const saved = new Map(
    attempt.responses.map((r) => [r.questionId, r.selectedOptionIds[0]]),
  );
  let score = 0;
  const writes = attempt.assessment.questions.map((question) => {
    const chosen = saved.get(question.id);
    const isCorrect = !!chosen && question.options.some((o) => o.id === chosen);
    const points = isCorrect ? question.points : 0;
    score += points;
    return db.questionResponse.upsert({
      where: {
        attemptId_questionId: { attemptId, questionId: question.id },
      },
      create: {
        attemptId,
        questionId: question.id,
        selectedOptionIds: [],
        isAnswered: false,
        isCorrect: false,
        pointsAwarded: 0,
      },
      update: { isCorrect, pointsAwarded: points },
    });
  });
  const now = new Date();
  // Only finish it if no other request finished it first.
  await db.$transaction([
    ...writes,
    db.assessmentAttempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS" },
      data: {
        status: "GRADED",
        submittedAt: now,
        lastAutosaveAt: null,
        autoScore: round(score, 2),
        totalScore: round(score, 2),
      },
    }),
  ]);
  return { score: round(score, 2) };
}
