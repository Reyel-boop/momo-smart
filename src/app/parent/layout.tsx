import { redirect } from "next/navigation";

import { Wordmark } from "~/app/_components/brand";
import { logout } from "~/app/login/actions";
import { auth } from "~/server/auth";
import { homeForRole } from "~/server/auth/home";

/** Parent portal: only parent accounts (role PARENT) get in. */
export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "PARENT") redirect(homeForRole(session.user.role));
  return (
    <div className="bg-canvas min-h-screen">
      <header className="border-line bg-surface border-b">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <Wordmark label="Parent" />
          <div className="flex items-center gap-3">
            <span className="text-muted hidden text-sm font-semibold sm:inline">{session.user.name}</span>
            <form action={logout}>
              <button type="submit" className="border-line text-ink hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-semibold">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="app-navy mx-auto max-w-4xl px-4 py-6">{children}</main>
    </div>
  );
}
