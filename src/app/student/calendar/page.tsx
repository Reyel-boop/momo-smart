import { redirect } from "next/navigation";

/** Students no longer have a calendar page. */
export default function StudentCalendar() {
  redirect("/student");
}
