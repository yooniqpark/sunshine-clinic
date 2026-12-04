import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { BlogCoverDocument } from "./blog-list";
import { hasJournalCover } from "./blog-seo";

export const JOURNAL_COVER_WIDTHS = [240, 480, 1200] as const;

export function journalCoverWidth(value: string | null) {
  if (value === null) return 1200;
  return JOURNAL_COVER_WIDTHS.find(width => String(width) === value) ?? null;
}

function cacheRoot() {
  // Outside public/uploads: cached drafts/obsolete bytes must never be directly addressable.
  return process.env.CLINIC_UPLOAD_DIR
    ? path.join(path.dirname(path.resolve(process.env.CLINIC_UPLOAD_DIR)), "cache", "journal-covers")
    : path.join(process.cwd(), ".next", "cache", "journal-covers");
}

export async function journalCoverResponse(
  request: Request,
  id: string,
  loadCover: (id: string) => Promise<BlogCoverDocument | null>,
  directory = cacheRoot(),
) {
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(id)) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const width = journalCoverWidth(query.get("w"));
  const format = query.get("format") ?? "jpeg";
  if (!width || (format !== "jpeg" && format !== "webp")) return new Response(null, { status: 404 });
  // Recheck publication on every request, including cache hits and conditional GETs.
  const post = await loadCover(id);
  if (!post?.published || !hasJournalCover(post.coverUrl)) return new Response(null, { status: 404 });
  const digest = createHash("sha256").update(post.coverUrl).update(`:${width}:${format}:84:v1`).digest("hex");
  const headers = {
    "Content-Type": format === "webp" ? "image/webp" : "image/jpeg",
    "Cache-Control": "public, max-age=300",
    "X-Content-Type-Options": "nosniff",
    ETag: `"${digest}"`,
  };
  if (request.headers.get("if-none-match") === headers.ETag) return new Response(null, { status: 304, headers });

  // Fixed slots per post/width/format bound disk growth across edits. The digest
  // inside each atomic file prevents stale bytes without retaining native buffers in RAM.
  const destination = path.join(directory, `${id}-${width}-${format}.cache`);
  try {
    const cached = await readFile(destination);
    if (cached.subarray(0, 65).toString("ascii") === digest + "\n") {
      return new Response(new Uint8Array(cached.subarray(65)), { headers });
    }
  } catch { /* Missing/unwritable cache is not a failed image request. */ }

  try {
    const { default: sharp } = await import("sharp");
    const encoded = post.coverUrl.slice(post.coverUrl.indexOf(",") + 1);
    const pipeline = sharp(Buffer.from(encoded, "base64"), { failOn: "error", limitInputPixels: 16_000_000 })
      .rotate()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#fff" });
    const image = await (format === "webp" ? pipeline.webp({ quality: 84, effort: 4 }) : pipeline.jpeg({ quality: 84 })).toBuffer();
    const temporary = path.join(directory, `.${id}-${randomUUID()}.tmp`);
    try {
      await mkdir(directory, { recursive: true, mode: 0o700 });
      await writeFile(temporary, Buffer.concat([Buffer.from(digest + "\n"), image]), { flag: "wx", mode: 0o600 });
      await rename(temporary, destination);
    } catch {
      await unlink(temporary).catch(() => undefined);
    }
    return new Response(new Uint8Array(image), { headers });
  } catch {
    return new Response(null, { status: 404 });
  }
}
