import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const slug = "managed-january-new-year-2027";
const approvedPoster = "/events/january-new-year-2027-blue-v2.webp";
const previousPosters = ["/events/new-year-sunrise-2027-v2.webp", "/events/january-new-year-2027-blue-v1.webp"];

/** Only replace the approved cover and framing, preserving every offer and admin setting. */
export function buildJanuaryPosterPatch(current, source) {
  if (source?.slug !== slug || current?.slug !== slug || source.photoUrl !== approvedPoster) {
    throw new Error("Unexpected January artwork target.");
  }
  if (![...previousPosters, approvedPoster].includes(current.photoUrl)) {
    throw new Error("January artwork was customized; review before replacing it.");
  }
  const document = JSON.parse(current.templateData);
  if (document?.template !== "price-list" || !Array.isArray(document.sections) || !document.theme) {
    throw new Error("Unrecognized January price-list data.");
  }
  document.posterFit = "contain";
  document.theme.background = source.bgColor;
  return { photoUrl: approvedPoster, bgColor: source.bgColor, templateData: JSON.stringify(document) };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== "--apply")) throw new Error("Usage: node scripts/release-january-poster.mjs [--apply]");
  const apply = args[0] === "--apply";
  const source = JSON.parse(await readFile("prisma/current-events.json", "utf8")).find(row => row.slug === slug);
  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(async tx => {
      const current = await tx.event.findUnique({ where: { slug } });
      if (!current) throw new Error("January event is missing; use the create-only seed first.");
      const patch = buildJanuaryPosterPatch(current, source);
      if (apply) {
        const updated = await tx.event.updateMany({
          where: { id: current.id, photoUrl: current.photoUrl, templateData: current.templateData }, data: patch,
        });
        if (updated.count !== 1) throw new Error("January event changed during release; retry after review.");
      }
      console.log(JSON.stringify({ applied: apply, slug, poster: patch.photoUrl, pricesAndPublicationPreserved: true }));
    });
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
