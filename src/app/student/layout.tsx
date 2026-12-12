import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { DemoBanner } from "~/app/_components/demo-banner";
import { env } from "~/env";
import { MomoChat } from "~/app/_components/momo-chat";
import { studentReminders } from "~/app/_components/reminders";
import { WhatsNew } from "~/app/_components/whats-new";
import { auth } from "~/server/auth";
import { homeForRole } from "~/server/auth/home";
import { isDemoEmail } from "~/server/demo/accounts";
import { api } from "~/trpc/server";
import { getDueTwoWeeks, getStudentOverview, withinAWeek } from "./_data";
import { LiveBanner } from "./_components/live-banner";
import { Sidebar } from "./_components/sidebar";
import { Topbar } from "./_components/topbar";

export const metadata: Metadata = {
  title: "Student Dashboard · Momo Smart",
  description: "Coursework, due dates, grades and attendance in one place.",
};

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  // Every student procedure is keyed by the student profile, so staff are sent
  // to their own home rather than a page that cannot load.
  if (session.user.role !== "STUDENT") redirect(homeForRole(session.user.role));
  if (session.user.mustChangePassword) redirect("/account/password");

  const [overview, dueTwoWeeks, unread] = await Promise.all([
    getStudentOverview(),
    getDueTwoWeeks(),
    api.notification.unreadCount(),
  ]);
  const dueSoon = withinAWeek(dueTwoWeeks);

  const studentName = overview.profile.user.name ?? "Student";

  return (
    <div className="theme-aral bg-canvas flex min-h-screen">
      <Sidebar
        gradeLevel={overview.profile.gradeLevel}
        dueCount={dueSoon.length}
        unreadMessages={unread}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {env.DEMO_MODE && isDemoEmail(session.user.email) && (
          <DemoBanner persona={studentName} />
        )}
        <LiveBanner />
        <Topbar
          termName={overview.term?.name ?? "Current term"}
          studentName={studentName}
          studentNumber={overview.profile.studentNumber}
          unreadNotifications={unread}
          email={overview.profile.user.email ?? null}
          image={overview.profile.user.image ?? null}
        />
        <main className="app-navy min-w-0 flex-1 px-5 py-6 lg:px-8">{children}</main>
      </div>
      <MomoChat role="STUDENT" firstName={studentName.split(" ")[0]} />
      <WhatsNew
        userId={session.user.id}
        role="student"
        firstName={studentName.split(" ")[0] ?? "there"}
        signedInAt={overview.profile.user.lastLoginAt?.toISOString() ?? null}
        reminders={studentReminders({
          due: dueSoon,
          unread,
          email: overview.profile.user.email,
          image: overview.profile.user.image,
        })}
      />
    </div>
  );
}
