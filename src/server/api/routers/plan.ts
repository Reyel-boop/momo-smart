import { z } from "zod";

import { createTRPCRouter, ownerProcedure } from "~/server/api/trpc";
import { PLANS } from "~/server/lib/plan";

/** The owner turns paid plans on by hand after a teacher pays. */
export const planRouter = createTRPCRouter({
  /** Every teacher in every school, newest first. */
  list: ownerProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.teacherProfile.findMany({
      orderBy: { user: { createdAt: "desc" } },
      select: {
        id: true,
        plan: true,
        planUntil: true,
        _count: { select: { sections: true } },
        user: {
          select: {
            name: true,
            email: true,
            createdAt: true,
            school: { select: { name: true } },
          },
        },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.user.name ?? "(no name)",
      email: r.user.email,
      school: r.user.school?.name ?? "",
      joined: r.user.createdAt,
      classes: r._count.sections,
      plan: r.plan,
      planUntil: r.planUntil,
    }));
  }),

  set: ownerProcedure
    .input(
      z.object({
        teacherId: z.string(),
        plan: z.enum(PLANS),
        /** yyyy-mm-dd, or empty for no end date. */
        until: z.string().max(10).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const until =
        input.until && /^\d{4}-\d{2}-\d{2}$/.test(input.until)
          ? new Date(`${input.until}T23:59:59+08:00`)
          : null;
      await ctx.db.teacherProfile.update({
        where: { id: input.teacherId },
        data: {
          plan: input.plan,
          planUntil:
            input.plan === "FREE" || input.plan === "LEGACY" ? null : until,
        },
      });
      return { ok: true };
    }),
});
