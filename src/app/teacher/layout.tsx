import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { DemoBanner } from "~/app/_components/demo-banner";
import { env } from "~/env";
import { MomoChat } from "~/app/_components/momo-chat";
import { teacherReminders } from "~/app/_components/reminders";
import { WhatsNew } from "~/app/_components/whats-new";
import { auth } from "~/server/auth";
import { homeForRole } from "~/server/auth/home";
import { isDemoEmail } from "~/server/demo/accounts";
import { api } from "~/trpc/server";
import { Sidebar } from "./_components/sidebar";
import { Topbar } from "./_components/topbar";

export const metadata: Metadata = {
  title: "Teacher Command Center · Momo Smart",
  description:
    "Rosters, grading queue, attendance and alerts for the school day.",
};

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  // Teacher pages are keyed by the teacher profile; the registrar has its own
  // portal.
  if (session.user.role !== "TEACHER") redirect(homeForRole(session.user.role));
  if (session.user.mustChangePassword) redirect("/account/password");

  const [me, overview, unread] = await Promise.all([
    api.user.me(),
    api.dashboard.teacherOverview(),
    api.notification.unreadCount(),
  ]);

  const teacherName = [me.title, me.name].filter(Boolean).join(" ");
  const sections = await api.course.mySections();
  // The sidebar's focus label follows whichever course the teacher runs most.
  const focus =
    sections[0]?.course.name ??
    me.teacherProfile?.department?.name ??
    "Faculty";

  return (
    <div className="bg-canvas flex min-h-screen">
      <Sidebar
        teacherName={teacherName || (me.name ?? "Teacher")}
        department={me.teacherProfile?.department?.name ?? "Faculty"}
        focus={focus}
        ungradedCount={overview.ungradedCount}
        unreadMessages={unread}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {env.DEMO_MODE && isDemoEmail(session.user.email) && (
          <DemoBanner persona={teacherName || (me.name ?? "a teacher")} />
        )}
        <Topbar
          termName={overview.term?.name ?? "Current term"}
          week={overview.term?.week ?? null}
          teacherName={me.name ?? "Teacher"}
          unreadNotifications={unread}
          department={me.teacherProfile?.department?.name ?? "Faculty"}
          email={me.email ?? null}
          image={me.image ?? null}
        />
        <main className="app-navy min-w-0 flex-1 px-5 py-6 lg:px-8">{children}</main>
      </div>
      <MomoChat
        role="TEACHER"
        firstName={
          me.title
            ? `${me.title} ${(me.name ?? "").split(" ").pop()}`
            : (me.name ?? "").split(" ")[0]
        }
      />
      <WhatsNew
        userId={session.user.id}
        role="teacher"
        firstName={
          me.title
            ? `${me.title} ${(me.name ?? "").split(" ").pop()}`
            : ((me.name ?? "").split(" ")[0] ?? "there")
        }
        signedInAt={me.lastLoginAt?.toISOString() ?? null}
        reminders={teacherReminders({
          ungraded: overview.ungradedCount,
          attendancePending: overview.attendancePending,
          atRisk: overview.atRiskCount,
          unread,
          email: me.email ?? null,
          image: me.image ?? null,
        })}
      />
    </div>
  );
}
