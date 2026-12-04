import type { PrismaClient } from "@prisma/client";
import type { BlogPost } from "./blog";
import { isJournalAlias, JOURNAL_ALIAS } from "./blog-seo";

export type BlogPostSummary = Omit<BlogPost, "html" | "coverUrl"> & { hasCover: boolean };
type SummaryRow = Omit<BlogPostSummary, "published" | "hasCover"> & { published: number | bigint; coverPrefix: string | null; coverLength: number | bigint | null };
type QueryClient = Pick<PrismaClient, "$queryRaw">;
const coverPrefix = /^data:image\/(?:jpeg|png|webp|avif|gif);base64,/i;

/** Project in SQLite: embedded document images must not cross into list renders. */
export async function queryBlogPostSummaries(db: QueryClient, includeDrafts = false): Promise<BlogPostSummary[]> {
  const rows = await db.$queryRaw<SummaryRow[]>`
    WITH documents AS (
      SELECT CASE WHEN json_valid(value) THEN value ELSE '{}' END AS document, updatedAt AS storedUpdatedAt
      FROM SiteContent WHERE "group" = ${"clinic-blog"} AND locale = ${"ko"} AND field = ${"post"}
    )
    SELECT json_extract(document, '$.id') AS id,
      json_extract(document, '$.title') AS title,
      json_extract(document, '$.category') AS category,
      json_extract(document, '$.excerpt') AS excerpt,
      json_extract(document, '$.sourceName') AS sourceName,
      json_extract(document, '$.published') AS published,
      json_extract(document, '$.createdAt') AS createdAt,
      json_extract(document, '$.updatedAt') AS updatedAt,
      substr(json_extract(document, '$.coverUrl'), 1, 64) AS coverPrefix,
      length(json_extract(document, '$.coverUrl')) AS coverLength
    FROM documents
    WHERE json_type(document, '$.id') = 'text'
      AND (${includeDrafts ? 1 : 0} = 1 OR json_extract(document, '$.published') = 1)
    ORDER BY storedUpdatedAt DESC
  `;
  const text = (value: unknown) => typeof value === "string" ? value : "";
  return rows.filter(row => /^[a-zA-Z0-9-]{1,80}$/.test(row.id)).map(row => ({
    id: row.id, title: text(row.title), category: row.category === "닥터스 노트" ? "닥터스 블로그" : text(row.category),
    excerpt: text(row.excerpt), sourceName: text(row.sourceName),
    published: Number(row.published) === 1, createdAt: text(row.createdAt), updatedAt: text(row.updatedAt),
    hasCover: typeof row.coverPrefix === "string" && coverPrefix.test(row.coverPrefix) && Number(row.coverLength) <= 17_000_000,
  })).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export type BlogCoverDocument = { coverUrl: string; updatedAt: string; published: boolean };

/** Cover requests need only the cover, never the much larger DOCX body. */
export async function queryBlogCover(db: QueryClient, id: string): Promise<BlogCoverDocument | null> {
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(id)) return null;
  const rows = await db.$queryRaw<{ coverUrl: string | null; updatedAt: string | null; published: number | bigint }[]>`
    WITH documents AS (
      SELECT CASE WHEN json_valid(value) THEN value ELSE '{}' END AS document
      FROM SiteContent WHERE "group" = ${"clinic-blog"} AND locale = ${"ko"} AND field = ${"post"} AND slug = ${id}
    )
    SELECT json_extract(document, '$.coverUrl') AS coverUrl,
      json_extract(document, '$.updatedAt') AS updatedAt,
      json_extract(document, '$.published') AS published
    FROM documents WHERE json_extract(document, '$.published') = 1 LIMIT 1
  `;
  const row = rows[0];
  return row && typeof row.coverUrl === "string" ? { coverUrl: row.coverUrl, updatedAt: row.updatedAt ?? "", published: Number(row.published) === 1 } : null;
}

export async function deduplicateBlogSummaries(posts: BlogPostSummary[], loadPost: (id: string) => Promise<BlogPost | null>) {
  const alias = posts.find(post => post.id === JOURNAL_ALIAS.from);
  const canonical = posts.find(post => post.id === JOURNAL_ALIAS.to);
  if (!alias?.published || !canonical?.published || alias.title.trim().normalize("NFC") !== canonical.title.trim().normalize("NFC")) return posts;
  const [aliasPost, canonicalPost] = await Promise.all([loadPost(alias.id), loadPost(canonical.id)]);
  return isJournalAlias(aliasPost, canonicalPost) ? posts.filter(post => post.id !== JOURNAL_ALIAS.from) : posts;
}
