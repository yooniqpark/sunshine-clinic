import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";

/** Photo-only update: do not reset custom copy, discounts, dates or visibility. */
export function buildExamPosterUpdate(current, source) {
  if (source.slug !== "managed-exam-special" || source.photoUrl !== "/events/exam-celebration-sharp-2026-v2.webp") {
    throw new Error("Unexpected approved exam poster.");
  }
  if (!["/events/exam-special-2026-v4.webp", "/events/exam-celebration-film-2026-v1.webp", source.photoUrl].includes(current.photoUrl)) {
    throw new Error("Exam photo was customized; review before replacing it.");
  }
  return { photoUrl: source.photoUrl };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const prisma = new PrismaClient();
  try {
    const rows = JSON.parse(await readFile("prisma/current-events.json", "utf8"));
    const source = rows.find(row => row.slug === "managed-exam-special");
    if (!source) throw new Error("Approved exam source is missing.");
    await prisma.$transaction(async tx => {
      const current = await tx.event.findUnique({ where: { slug: source.slug } });
      if (!current) throw new Error("Exam event is missing.");
      const patch = buildExamPosterUpdate(current, source);
      if (apply) await tx.event.update({ where: { id: current.id }, data: patch });
      console.log(JSON.stringify({ applied: apply, slug: source.slug, photoOnly: true }));
    });
  } finally { await prisma.$disconnect(); }
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
