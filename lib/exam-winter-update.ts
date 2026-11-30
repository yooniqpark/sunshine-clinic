import { normalizeEventTemplateData } from "@yooniqpark/clinic-core/lib/event-template";
import { getExamWinterContent } from "./winter-notices";

/** Only update the named exam campaign; never change publication, dates or other events. */
export function buildExamWinterUpdate(current: { templateData: string | null }) {
  const document = normalizeEventTemplateData(current.templateData);
  const oldRows = document.sections.flatMap(section => section.rows);
  if (document.sections.length !== 1 || oldRows.length !== 2 ||
    oldRows[0].eventPrice !== "10%" || oldRows[1].eventPrice !== "20%") {
    throw new Error("Exam event has unexpected custom sections or discounts; review before changing it.");
  }
  const copy = getExamWinterContent("ko");
  const localized = (pick: (locale: string) => string) =>
    ({ ko: pick("ko"), en: pick("en"), ja: pick("ja"), zh: pick("zh") });
  const section = document.sections[0];
  document.posterFit = "cover";
  document.theme.background = "#f8f8f6";
  document.closingCopy = localized(locale => getExamWinterContent(locale).closingCopy);
  section.menuLabel = localized(locale => getExamWinterContent(locale).categories[0].name);
  section.title = section.menuLabel;
  section.description = localized(locale => getExamWinterContent(locale).subtitle);
  section.rows = section.rows.map((row, index) => ({
    ...row,
    name: localized(locale => getExamWinterContent(locale).categories[0].rows[index].name),
    description: localized(() => ""),
  }));
  return {
    title: copy.title, desc: copy.subtitle, body: copy.closingCopy,
    photoUrl: copy.poster, templateData: JSON.stringify(document),
  };
}
