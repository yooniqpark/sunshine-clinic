import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Append the approved supplement without overwriting customized offers or visibility. */
export function buildDecemberSupplement(current, source) {
  if (source.slug !== "managed-december-winter-2026") throw new Error("Unexpected release target.");
  const document = JSON.parse(current.templateData);
  const approved = JSON.parse(source.templateData);
  if (approved.sections?.length !== 5 || approved.sections.flatMap(section => section.rows).length !== 20) {
    throw new Error("The approved source must contain five sections and twenty offers.");
  }
  if (![3, 5].includes(document.sections?.length) ||
    JSON.stringify(document.sections.slice(0, 3)) !== JSON.stringify(approved.sections.slice(0, 3))) {
    throw new Error("The original December offers were customized; review before updating.");
  }
  if (document.sections.length === 5 &&
    JSON.stringify(document.sections.slice(3)) !== JSON.stringify(approved.sections.slice(3))) {
    throw new Error("The supplementary offers were customized; review before updating.");
  }
  document.sections = [...document.sections.slice(0, 3), ...approved.sections.slice(3)];
  document.vatNote = approved.vatNote;
  document.closingCopy = approved.closingCopy;
  return { period: source.period, body: source.body, templateData: JSON.stringify(document) };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const prisma = new PrismaClient();
  try {
    const rows = JSON.parse(await readFile("prisma/current-events.json", "utf8"));
    const source = rows.find(row => row.slug === "managed-december-winter-2026");
    if (!source) throw new Error("Approved December source is missing.");
    await prisma.$transaction(async tx => {
      const current = await tx.event.findUnique({ where: { slug: source.slug } });
      if (!current) throw new Error("December event is missing; use the create-only seed first.");
      const patch = buildDecemberSupplement(current, source);
      if (apply) {
        await tx.event.update({ where: { id: current.id }, data: patch });
        for (const translation of source.translations) {
          await tx.eventTranslation.upsert({
            where: { eventId_locale: { eventId: current.id, locale: translation.locale } },
            create: { eventId: current.id, ...translation }, update: { body: translation.body },
          });
        }
      }
      console.log(JSON.stringify({ applied: apply, slug: source.slug, offers: 20, publicationAndDatesPreserved: true }));
    });
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
