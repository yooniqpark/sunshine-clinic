import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";

// Explicit one-off release step. Never run automatically or reset publication/dates.
const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();
try {
  const rows = JSON.parse(await readFile("prisma/current-events.json", "utf8"));
  const source = rows.find(row => row.slug === "managed-exam-special");
  if (!source) throw new Error("Approved exam event source is missing.");
  await prisma.$transaction(async tx => {
    const current = await tx.event.findUnique({ where: { slug: source.slug } });
    if (!current) throw new Error("Exam event is missing; use the create-only seed first.");
    if (!["/events/exam-special-2026-v3.jpg", source.photoUrl].includes(current.photoUrl)) {
      throw new Error("Exam photo was customized; review before replacing it.");
    }
    const document = JSON.parse(current.templateData);
    const approved = JSON.parse(source.templateData);
    const section = document.sections?.[0];
    if (document.sections?.length !== 1 || section?.rows?.length !== 2 ||
      section.rows[0].eventPrice !== "10%" || section.rows[1].eventPrice !== "20%") {
      throw new Error("Exam discounts were customized; review before replacing content.");
    }
    document.posterFit = approved.posterFit;
    document.theme.background = approved.theme.background;
    document.closingCopy = approved.closingCopy;
    const target = approved.sections[0];
    section.menuLabel = target.menuLabel;
    section.title = target.title;
    section.description = target.description;
    section.rows.forEach((row, index) => {
      row.name = target.rows[index].name;
      row.description = target.rows[index].description;
    });
    if (apply) {
      await tx.event.update({ where: { id: current.id }, data: {
        title: source.title, desc: source.desc, body: source.body,
        photoUrl: source.photoUrl, templateData: JSON.stringify(document),
      } });
      for (const translation of source.translations) {
        await tx.eventTranslation.upsert({
          where: { eventId_locale: { eventId: current.id, locale: translation.locale } },
          create: { eventId: current.id, ...translation }, update: translation,
        });
      }
    }
    console.log(JSON.stringify({ applied: apply, slug: source.slug, publicationAndDatesPreserved: true }));
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
