import { redirect } from "next/navigation";

import { examHref } from "~/lib/exam";

/** The old Exam address: it is the Reviewer now. */
export default async function OldExamPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  redirect(examHref(courseId));
}
