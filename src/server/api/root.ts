import { adminRouter } from "~/server/api/routers/admin";
import { alertRouter } from "~/server/api/routers/alert";
import { announcementRouter } from "~/server/api/routers/announcement";
import { assessmentRouter } from "~/server/api/routers/assessment";
import { assignmentRouter } from "~/server/api/routers/assignment";
import { advisoryRouter } from "~/server/api/routers/advisory";
import { parentRouter } from "~/server/api/routers/parent";
import { attendanceRouter } from "~/server/api/routers/attendance";
import { calendarRouter } from "~/server/api/routers/calendar";
import { courseRouter } from "~/server/api/routers/course";
import { dashboardRouter } from "~/server/api/routers/dashboard";
import { gradingRouter } from "~/server/api/routers/grading";
import { lessonRouter } from "~/server/api/routers/lesson";
import { gameRouter } from "~/server/api/routers/game";
import { natRouter } from "~/server/api/routers/nat";
import { liveRouter } from "~/server/api/routers/live";
import { raceRouter } from "~/server/api/routers/race";
import { schoolRouter } from "~/server/api/routers/school";
import { planRouter } from "~/server/api/routers/plan";
import { sponsorRouter } from "~/server/api/routers/sponsor";
import { messageRouter } from "~/server/api/routers/message";
import { notificationRouter } from "~/server/api/routers/notification";
import { submissionRouter } from "~/server/api/routers/submission";
import { userRouter } from "~/server/api/routers/user";
import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";

/**
 * The primary router for the Momo Smart LMS API.
 *
 *   user          identity, profiles, roster search
 *   course        sections, rosters, syllabus, enrolment
 *   lesson        lesson delivery, video progress, notes
 *   live          Kahoot-style Live Quiz games
 *   game          course games: Code Quest, Call Simulator
 *   race          Group Race: five teams per class racing on stars
 *   assignment    assignment + rubric authoring, "due soon"
 *   submission    student submissions and attachments
 *   grading       priority queue, rubric grading, gradebook
 *   assessment    timed online assessments and proctoring
 *   attendance    period attendance and daily rates
 *   alert         at-risk detection and interventions
 *   dashboard     teacher command center + student overview
 *   announcement  section and school announcements
 *   message       direct messaging
 *   notification  in-app notification feed
 *   calendar      agenda, timetable and office hours
 *   admin         registrar: accounts, classes and enrollment
 *   school        owner: schools, their admins, switching schools
 *   sponsor       labeled educational sponsor cards on the results screen
 */
export const appRouter = createTRPCRouter({
  admin: adminRouter,
  school: schoolRouter,
  sponsor: sponsorRouter,
  plan: planRouter,
  user: userRouter,
  course: courseRouter,
  lesson: lessonRouter,
  live: liveRouter,
  game: gameRouter,
  nat: natRouter,
  race: raceRouter,
  assignment: assignmentRouter,
  submission: submissionRouter,
  grading: gradingRouter,
  assessment: assessmentRouter,
  attendance: attendanceRouter,
  advisory: advisoryRouter,
  parent: parentRouter,
  alert: alertRouter,
  dashboard: dashboardRouter,
  announcement: announcementRouter,
  message: messageRouter,
  notification: notificationRouter,
  calendar: calendarRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.dashboard.teacherOverview();
 */
export const createCaller = createCallerFactory(appRouter);
