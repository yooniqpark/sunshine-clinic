import CoreChatPage from "@yooniqpark/clinic-core/admin/chats/page";
import { auth } from "@yooniqpark/clinic-core/auth";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminChatsPage(
  props: Parameters<typeof CoreChatPage>[0],
) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const role = (session.user as { role?: string }).role;
  if (role !== "ADMIN" && role !== "EDITOR") notFound();

  return CoreChatPage(props);
}
