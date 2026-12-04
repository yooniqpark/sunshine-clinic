import { getBlogCover } from "@/lib/blog";
import { journalCoverResponse } from "@/lib/journal-cover-response";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (locale !== "ko") return new Response(null, { status: 404 });
  return journalCoverResponse(request, id, getBlogCover);
}
