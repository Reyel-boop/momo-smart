import Link from "next/link";

import {
  BellIcon,
  HelpIcon,
  PlusCircleIcon,
  SearchIcon,
} from "~/app/_components/icons";
import { UserMenu } from "~/app/_components/user-menu";

export function Topbar({
  termName,
  studentName,
  studentNumber,
  unreadNotifications,
  email,
  image,
}: {
  termName: string;
  studentName: string;
  studentNumber: string;
  unreadNotifications: number;
  email: string | null;
  image: string | null;
}) {
  return (
    <header className="bg-navy sticky top-0 z-10 text-white shadow-sm">
      <div className="flex items-center gap-4 py-3 pr-5 pl-16 lg:pl-5">
        <span className="min-w-0 truncate px-2 py-1.5 text-sm font-extrabold text-white">
          {termName}
        </span>

        <form
          action="/student/search"
          role="search"
          className="relative hidden max-w-md min-w-0 flex-1 md:block"
        >
          <label htmlFor="topbar-search" className="sr-only">
            Search
          </label>
          <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/70" />
          <input
            id="topbar-search"
            type="search"
            name="q"
            placeholder="Search courses, lessons, assignments…"
            className="focus:text-ink focus:placeholder:text-muted w-full rounded-xl border border-white/25 bg-white/10 py-2.5 pr-4 pl-9 text-sm text-white transition outline-none placeholder:text-white/70 focus:bg-white focus:ring-4 focus:ring-white/20"
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link
            href="/student/assignments"
            className="bg-pumpkin text-ink hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition hover:brightness-105 sm:inline-flex"
          >
            <PlusCircleIcon className="size-4" />
            New Submission
          </Link>
          <Link
            href="/student/notifications"
            className="relative rounded-lg p-2 text-white/85 transition hover:bg-white/10 hover:text-white"
            aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ""}`}
          >
            <BellIcon className="size-5" />
            {unreadNotifications > 0 && (
              <span className="bg-pumpkin absolute top-1.5 right-1.5 size-2 rounded-full" />
            )}
          </Link>
          <Link
            href="/student/help"
            className="rounded-lg p-2 text-white/85 transition hover:bg-white/10 hover:text-white"
            aria-label="Help"
          >
            <HelpIcon className="size-5" />
          </Link>

          <UserMenu
            onDark
            name={studentName}
            subtitle={`ID: #${studentNumber}`}
            email={email}
            image={image}
            base="/student"
            profileHref="/student/profile"
          />
        </div>
      </div>
    </header>
  );
}
