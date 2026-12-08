"use server";

import { hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { z } from "zod";

import { signIn } from "~/server/auth";
import { db } from "~/server/db";
import { cleanParentCode } from "~/server/lib/parent-code";

export type JoinState = { error: string | null; values?: { code: string; name: string; email: string } };

const schema = z.object({
  code: z.string().trim().min(8, "Enter the 8-character code from the class adviser.").max(20),
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(8, "Use a password of at least 8 characters.").max(200),
});

/** Creates a parent account linked to the learner whose code was given. */
export async function joinAsParent(_prev: JoinState, form: FormData): Promise<JoinState> {
  const text = (key: string) => {
    const v = form.get(key);
    return typeof v === "string" ? v : "";
  };
  const raw = { code: text("code"), name: text("name"), email: text("email"), password: text("password") };
  const values = { code: raw.code, name: raw.name, email: raw.email };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details.", values };
  const input = parsed.data;

  const student = await db.studentProfile.findUnique({
    where: { parentCode: cleanParentCode(input.code) },
    select: { id: true, user: { select: { schoolId: true } } },
  });
  if (!student) return { error: "That code didn't match. Check it with the class adviser.", values };

  const taken = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (taken) {
    return {
      error: "This email already has a Momo account. Sign in, then add your child's code on your parent page.",
      values,
    };
  }

  await db.user.create({
    data: {
      name: input.name,
      email: input.email,
      role: "PARENT",
      schoolId: student.user.schoolId,
      passwordHash: await hash(input.password, 10),
      children: { create: { studentId: student.id } },
    },
  });

  try {
    await signIn("credentials", { email: input.email, password: input.password, redirectTo: "/parent" });
  } catch (error) {
    if (error instanceof AuthError) return { error: "Your account was made. Please sign in.", values };
    throw error;
  }
  return { error: null };
}
