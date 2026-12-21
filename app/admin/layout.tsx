import CoreAdminLayout from "@yooniqpark/clinic-core/admin/layout";
import { auth } from "@yooniqpark/clinic-core/auth";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ADMIN_GATE_COOKIE, adminEntryConfig, verifyAdminGate } from "@/lib/admin-entry";

export { metadata } from "@yooniqpark/clinic-core/admin/layout";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const config = adminEntryConfig();
  const gate = (await cookies()).get(ADMIN_GATE_COOKIE)?.value;
  if (config.mode === "locked" || (!session?.user && !verifyAdminGate(config, gate))) notFound();
  if (session?.user && (session.user as { role?: string }).role !== "ADMIN") notFound();
  return CoreAdminLayout({ children });
}
