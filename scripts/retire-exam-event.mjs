// Unpublish only the retired exam event. Keep its content, translations and artwork.
import { PrismaClient } from "@prisma/client";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const RETIRED_EXAM_SLUG = "managed-exam-special";

export function buildExamRetirementPatch(current) {
  if (current?.slug !== RETIRED_EXAM_SLUG || typeof current.published !== "boolean") {
    throw new Error("Unexpected exam retirement target.");
  }
  return { published: false };
}

export async function retireExamEvent(prisma, apply = false) {
  return prisma.$transaction(async tx => {
    const current = await tx.event.findUnique({ where: { slug: RETIRED_EXAM_SLUG } });
    if (!current) return { slug: RETIRED_EXAM_SLUG, found: false, applied: false, changed: false };
    const patch = buildExamRetirementPatch(current);
    if (apply && current.published) {
      const result = await tx.event.updateMany({
        where: { id: current.id, slug: RETIRED_EXAM_SLUG, published: true, updatedAt: current.updatedAt },
        data: patch,
      });
      if (result.count !== 1) throw new Error("Exam event changed during retirement; retry after review.");
    }
    return { slug: RETIRED_EXAM_SLUG, found: true, applied: apply, changed: apply && current.published, contentPreserved: true };
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== "--apply")) {
    throw new Error("Usage: node scripts/retire-exam-event.mjs [--apply]");
  }
  const prisma = new PrismaClient();
  try {
    console.log(JSON.stringify(await retireExamEvent(prisma, args[0] === "--apply")));
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
