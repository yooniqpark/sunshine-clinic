import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import type { BlogPost } from "../lib/blog";
import { deduplicateBlogSummaries, queryBlogCover, queryBlogPostSummaries, type BlogPostSummary } from "../lib/blog-list";
import { journalCoverResponse, journalCoverWidth } from "../lib/journal-cover-response";
import { JOURNAL_ALIAS, journalCoverPath } from "../lib/blog-seo";

let directory: string;
let db: PrismaClient;
let coverUrl: string;
test("responsive thumbnails retain a single original grid item without a picture/source wrapper", async () => {
  const page = await readFile(new URL("../app/[locale]/(site)/journal/page.tsx", import.meta.url), "utf8");
  assert.match(page, /return <img /);
  assert.match(page, /width=\{480\} height=\{480\} className=\{className\}/);
  assert.match(page, /loading="lazy" decoding="async"/);
  assert.doesNotMatch(page, /<picture\b|<source\b|className="contents"/);
});
const fixture = (id: string, extra: Partial<BlogPost> = {}): BlogPost => ({
  id, title: "테스트 원고", category: "닥터스 노트", excerpt: "요약", sourceName: "test.docx",
  html: '<p>원고 본문</p><img src="data:image/png;base64,' + "A".repeat(1_000_000) + '">',
  coverUrl, published: true, createdAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-02T00:00:00Z", ...extra,
});

async function insert(value: string, slug: string, locale = "ko", group = "clinic-blog") {
  await db.$executeRaw`INSERT INTO SiteContent (id, "group", slug, locale, field, value) VALUES (${slug + locale}, ${group}, ${slug}, ${locale}, ${"post"}, ${value})`;
}

before(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), "sunshine-blog-performance-"));
  db = new PrismaClient({ datasourceUrl: "file:" + path.join(directory, "fixture.db") });
  await db.$executeRaw`CREATE TABLE SiteContent (id TEXT, "group" TEXT, slug TEXT, locale TEXT, field TEXT, value TEXT, updatedAt INTEGER DEFAULT 0)`;
  coverUrl = "data:image/png;base64," + (await sharp({ create: { width: 1200, height: 700, channels: 3, background: "#d3b69c" } }).png().toBuffer()).toString("base64");
  await insert(JSON.stringify(fixture("older")), "older");
  await insert(JSON.stringify(fixture("newer", { createdAt: "2026-12-01T00:00:00Z" })), "newer");
  await insert(JSON.stringify(fixture("draft", { published: false })), "draft");
  await insert("{broken-json", "malformed");
  await insert("null", "null-json");
  await insert('"scalar"', "string-json");
  await insert("42", "number-json");
  await insert(JSON.stringify(fixture("invalid/path")), "invalid");
  await insert(JSON.stringify(fixture("english")), "english", "en");
  await insert(JSON.stringify(fixture("unrelated")), "unrelated", "ko", "other-group");
});

after(async () => {
  await db?.$disconnect();
  if (directory) await rm(directory, { recursive: true, force: true });
});

test("SQLite projects small summaries, preserving order/category/cover and excluding drafts and malformed records", async () => {
  const posts = await queryBlogPostSummaries(db);
  assert.deepEqual(posts.map(post => post.id), ["newer", "older"]);
  assert.equal(posts[0].category, "닥터스 블로그");
  assert.equal(posts[0].hasCover, true);
  assert.equal(posts[0].sourceName, "test.docx");
  assert.ok(Buffer.byteLength(JSON.stringify(posts)) < 2000, "Megabyte document bodies must stay inside SQLite");
  assert.ok(!JSON.stringify(posts).includes("data:image"));
  assert.ok(!("html" in posts[0]) && !("coverUrl" in posts[0]));
  assert.equal((await queryBlogPostSummaries(db, true)).length, 3);
  assert.equal(journalCoverPath(posts[0]), "/journal/newer/cover?v=2026-11-02T00%3A00%3A00Z");
});

test("cover-only projection excludes the body, is parameterized, and never exposes drafts", async () => {
  const cover = await queryBlogCover(db, "older");
  assert.deepEqual(cover, { coverUrl, published: true, updatedAt: "2026-11-02T00:00:00Z" });
  assert.equal(await queryBlogCover(db, "draft"), null);
  assert.equal(await queryBlogCover(db, "malformed"), null);
  assert.equal(await queryBlogCover(db, "' OR 1=1 --"), null);
  assert.equal(await queryBlogCover(db, "missing"), null);
});

test("same-createdAt posts retain the existing database-updatedAt tie-breaker, and scalar fields cannot break rendering", async () => {
  await insert(JSON.stringify(fixture("tie-older")), "tie-older");
  await insert(JSON.stringify(fixture("tie-newer")), "tie-newer");
  await insert(JSON.stringify({ ...fixture("scalar-fields"), title: 123, category: null, sourceName: false, excerpt: 456 }), "scalar-fields");
  await db.$executeRaw`UPDATE SiteContent SET updatedAt = 10 WHERE slug = ${"tie-older"}`;
  await db.$executeRaw`UPDATE SiteContent SET updatedAt = 20 WHERE slug = ${"tie-newer"}`;
  try {
    const summaries = await queryBlogPostSummaries(db);
    assert.deepEqual(summaries.filter(post => post.id.startsWith("tie-")).map(post => post.id), ["tie-newer", "tie-older"]);
    const scalar = summaries.find(post => post.id === "scalar-fields")!;
    for (const value of [scalar.title, scalar.category, scalar.sourceName, scalar.excerpt]) assert.equal(typeof value, "string");
    assert.equal(scalar.category, "");
  } finally {
    await db.$executeRaw`DELETE FROM SiteContent WHERE slug IN (${"tie-older"}, ${"tie-newer"}, ${"scalar-fields"})`;
  }
});

test("metadata and cover queries reflect edits and unpublishing without a stale RAM cache", async () => {
  const edited = fixture("older", { title: "저장 직후 제목", published: false });
  await db.$executeRaw`UPDATE SiteContent SET value = ${JSON.stringify(edited)} WHERE slug = ${"older"}`;
  try {
    assert.deepEqual((await queryBlogPostSummaries(db)).map(post => post.id), ["newer"]);
    assert.equal((await queryBlogPostSummaries(db, true)).find(post => post.id === "older")?.title, edited.title);
    assert.equal(await queryBlogCover(db, "older"), null);
  } finally {
    await db.$executeRaw`UPDATE SiteContent SET value = ${JSON.stringify(fixture("older"))} WHERE slug = ${"older"}`;
  }
});

test("fixed-pair deduplication loads no unrelated bodies and responds to edits/unpublishing", async () => {
  const post = fixture(JOURNAL_ALIAS.to, { html: "<p>본문</p>" });
  const alias = fixture(JOURNAL_ALIAS.from, { html: "<p>본 문</p>" });
  const summary = (p: BlogPost): BlogPostSummary => ({
    id: p.id, title: p.title, category: p.category, excerpt: p.excerpt, sourceName: p.sourceName,
    published: p.published, createdAt: p.createdAt, updatedAt: p.updatedAt, hasCover: true,
  });
  const posts = [summary(fixture("unrelated")), summary(alias), summary(post)];
  const loaded: string[] = [];
  const load = async (id: string) => { loaded.push(id); return id === alias.id ? alias : post; };
  assert.deepEqual((await deduplicateBlogSummaries(posts, load)).map(post => post.id), ["unrelated", JOURNAL_ALIAS.to]);
  assert.deepEqual(loaded.sort(), [JOURNAL_ALIAS.from, JOURNAL_ALIAS.to].sort());
  alias.html = "<p>별도 원고</p>";
  assert.deepEqual(await deduplicateBlogSummaries(posts, load), posts);
  loaded.length = 0;
  assert.deepEqual(await deduplicateBlogSummaries([posts[0], posts[1]], load), [posts[0], posts[1]]);
  assert.deepEqual(loaded, []);
  const changedTitles = posts.map(p => p.id === alias.id ? { ...p, title: "수정된 제목" } : p);
  assert.deepEqual(await deduplicateBlogSummaries(changedTitles, load), changedTitles);
  assert.deepEqual(loaded, []);
});

test("cover variants are bounded, cache privately without another transform, and revalidate publication", async () => {
  const cache = path.join(directory, "covers");
  const document = { coverUrl, published: true, updatedAt: "now" };
  let reads = 0;
  const load = async () => { reads++; return document; };
  const request = (query = "w=240&format=webp", headers?: HeadersInit) => new Request("https://example.test/journal/example/cover?" + query, { headers });
  let response = await journalCoverResponse(request(), "example", load, cache);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  const etag = response.headers.get("etag")!;
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal((await sharp(bytes).metadata()).width, 240);
  assert.equal((await sharp(bytes).metadata()).height, 140);
  const filename = path.join(cache, "example-240-webp.cache");
  const modified = (await stat(filename)).mtimeMs;
  assert.ok((await readFile(filename)).subarray(65).equals(bytes));
  response = await journalCoverResponse(request(), "example", load, cache);
  assert.ok(Buffer.from(await response.arrayBuffer()).equals(bytes));
  assert.equal((await stat(filename)).mtimeMs, modified, "Cache hits must skip recompression");
  assert.equal(reads, 2, "Cache hits still recheck publication");
  assert.equal((await journalCoverResponse(request(undefined, { "if-none-match": etag }), "example", load, cache)).status, 304);
  document.published = false;
  assert.equal((await journalCoverResponse(request(undefined, { "if-none-match": etag }), "example", load, cache)).status, 404);
  document.published = true;
  document.coverUrl = "data:image/png;base64," + (await sharp({ create: { width: 1200, height: 700, channels: 3, background: "#123456" } }).png().toBuffer()).toString("base64");
  response = await journalCoverResponse(request(), "example", load, cache);
  assert.notEqual(response.headers.get("etag"), etag, "Changed cover bypasses the old cache without a long stale TTL");
  assert.equal((await readdir(cache)).length, 1, "Cover edits replace a fixed cache slot");
  response = await journalCoverResponse(request(""), "example", load, cache);
  assert.equal(response.headers.get("content-type"), "image/jpeg", "Existing social-image URL remains JPEG/1200px");
  assert.equal((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width, 1200);
  for (const invalid of ["w=241", "w=0", "w=999999", "w=0240", "format=svg", "format=avif"]) {
    assert.equal((await journalCoverResponse(request(invalid), "example", load, cache)).status, 404, invalid);
  }
  assert.equal((await journalCoverResponse(request(), "../escape", load, cache)).status, 404);
  assert.equal((await journalCoverResponse(request(), "example", load, path.join(directory, "fixture.db"))).status, 200, "Image availability must not depend on a writable cache directory");
  assert.equal(journalCoverWidth(null), 1200);
});
