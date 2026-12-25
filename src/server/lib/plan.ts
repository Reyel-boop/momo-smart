/** Classes a teacher on the Free plan can have in a term. */
export const FREE_CLASSES = 1;

export const PLANS = ["FREE", "PRO", "PRO_PLUS", "SCHOOL", "LEGACY"] as const;
export type PlanId = (typeof PLANS)[number];

export const PLAN_LABEL: Record<PlanId, string> = {
  FREE: "Free (1 class)",
  PRO: "Teacher Pro",
  PRO_PLUS: "Teacher Pro+",
  SCHOOL: "School",
  LEGACY: "Free forever (early user)",
};

/** True when the teacher may have more than one class. */
export function hasUnlimitedClasses(
  p: { plan: string; planUntil: Date | null } | null | undefined,
  now = new Date(),
) {
  if (!p || p.plan === "FREE") return false;
  if (p.plan === "LEGACY") return true;
  return !p.planUntil || p.planUntil > now;
}
