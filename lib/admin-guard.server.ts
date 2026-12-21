import "server-only";
import { cache } from "react";
import { auth } from "@yooniqpark/clinic-core/auth";
import { notFound, redirect } from "next/navigation";

// The maintained Core auth patch rechecks the current database role for every
// session, including imported Core Server Actions and API handlers.
export const requireAdministrator = cache(async () => {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  if ((session.user as { role?: string }).role !== "ADMIN") notFound();
  return session.user;
});

export function withAdminPage<Args extends unknown[], Result>(render: (...args: Args) => Result) {
  return async (...args: Args) => {
    await requireAdministrator();
    return await render(...args);
  };
}
