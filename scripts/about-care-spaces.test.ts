import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  CLINIC_CARE_SPACE_IMAGES,
  CLINIC_EXISTING_SPACE_IMAGES,
  getClinicSpaceGalleryItems,
  type ClinicCareSpacesContent,
  type ClinicSpaceGalleryContent,
} from "../lib/clinic-care-spaces";

const root = process.cwd();

async function copy(locale: string): Promise<ClinicCareSpacesContent> {
  const data = JSON.parse(await fs.readFile(path.join(root, "messages", `${locale}.json`), "utf8"));
  return data.v2.about.careSpaces;
}

function leaves(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(leaves);
  if (value && typeof value === "object") return Object.values(value).flatMap(leaves);
  return [];
}

test("all clinic locales describe the same three approved care spaces without fallback", async () => {
  for (const locale of ["ko", "en", "ja", "zh"]) {
    const content = await copy(locale);
    assert.ok(content, `${locale} careSpaces content missing`);
    assert.deepEqual(Object.keys(content).sort(), ["callBell", "couple", "description", "kicker", "title", "vip"]);
    for (const key of ["callBell", "couple"] as const) {
      assert.deepEqual(Object.keys(content[key]).sort(), ["description", "imageAlt", "title"]);
    }
    assert.deepEqual(Object.keys(content.vip).sort(), ["description", "features", "imageAlt", "title"]);
    assert.equal(content.vip.features.length, 3, `${locale}: personal locker, vanity and private care area`);
    for (const feature of content.vip.features) assert.deepEqual(Object.keys(feature).sort(), ["body", "title"]);
    for (const line of leaves(content)) {
      assert.ok(line.trim(), `${locale}: empty localized copy`);
      if (locale !== "ko") assert.doesNotMatch(line, /[가-힣]/, `${locale}: Korean fallback`);
    }
  }
  const ko = await copy("ko");
  assert.match(ko.vip.title, /VIP/);
  assert.match(ko.vip.features.map(feature => feature.title).join(" "), /라커/);
  assert.match(ko.vip.features.map(feature => feature.title).join(" "), /정비/);
  assert.match(ko.callBell.description, /회복/);
  assert.match(ko.callBell.description, /언제든/);
  assert.match(ko.couple.title, /커플/);
  assert.doesNotMatch(ko.callBell.description, /응급|즉시|24시간/);
});

test("supplied photos are compact web images with their source proportions and no EXIF", async () => {
  let totalBytes = 0;
  for (const image of Object.values(CLINIC_CARE_SPACE_IMAGES)) {
    const file = path.join(root, "public", image.src);
    const data = await fs.readFile(file);
    const metadata = await sharp(data).metadata();
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, image.width);
    assert.equal(metadata.height, image.height);
    assert.ok(data.length < 300_000, `${image.src} exceeds its image budget`);
    assert.equal(metadata.exif, undefined);
    assert.equal(metadata.xmp, undefined);
    assert.equal(metadata.iptc, undefined);
    totalBytes += data.length;
  }
  assert.ok(totalBytes < 700_000, "the three interior photos should not add a large download");
});

test("all five original space photos retain their localized captions and source proportions", async () => {
  const existingImages = Object.values(CLINIC_EXISTING_SPACE_IMAGES);
  assert.equal(existingImages.length, 5);
  const allPaths = [...existingImages, ...Object.values(CLINIC_CARE_SPACE_IMAGES)].map(image => image.src);
  assert.equal(new Set(allPaths).size, 8, "the mixed gallery must contain eight distinct photos");
  assert.deepEqual(existingImages.map(image => image.copyIndex).sort(), [0, 1, 2, 3, 4]);
  for (const image of existingImages) {
    const metadata = await sharp(path.join(root, "public", image.src)).metadata();
    assert.equal(metadata.width, image.width);
    assert.equal(metadata.height, image.height);
  }
  for (const locale of ["ko", "en", "ja", "zh"]) {
    const messages = JSON.parse(await fs.readFile(path.join(root, "messages", `${locale}.json`), "utf8"));
    const gallery = messages.v2.about;
    assert.equal(gallery.spaces.length, 5, `${locale}: all original photo captions must remain`);
    for (const value of leaves([gallery.spaceKicker, gallery.spaceTitleLead, gallery.spaceTitleAccent, gallery.spaceDesc, gallery.spaces])) {
      assert.ok(value.trim());
      if (locale !== "ko") assert.doesNotMatch(value, /[가-힣]/, `${locale}: Korean gallery fallback`);
    }
  }
});

test("one server-rendered gallery integrates existing and new photos while preserving navigation and SEO", async () => {
  const component = await fs.readFile(path.join(root, "components/ClinicCareSpaces.tsx"), "utf8");
  const page = await fs.readFile(path.join(root, "app/[locale]/(site)/about/page.tsx"), "utf8");
  assert.doesNotMatch(component, /["']use client["']|setInterval|<video|<canvas|unoptimized/);
  assert.equal(component.match(/id="tour"/g)?.length, 1);
  assert.equal(component.match(/id="care-spaces"/g)?.length, 1);
  assert.match(component, /id="care-spaces"/);
  assert.match(component, /aria-labelledby="care-spaces-title"/);
  assert.match(component, /loading="lazy"/);
  assert.match(component, /sizes=/);
  assert.match(component, /className="object-cover"/);
  assert.match(component, /locale === "ko" \? " break-keep" : ""/);
  assert.equal(page.match(/<ClinicCareSpaces\b/g)?.length, 1);
  assert.doesNotMatch(page, /SPACE_IMGS|id="tour"/);
  assert.match(component, /gallery\.titleLead/);
  assert.match(component, /gallery\.titleAccent/);
  assert.doesNotMatch(component, /content\.(title|kicker|description)\b/, "the integrated gallery must not repeat the old standalone introduction");
  assert.match(component, /getClinicSpaceGalleryItems\(gallery, content\)/);
  assert.match(component, /items\.map/);
  assert.match(component, /aspect-\[3\/2\]/);
  assert.equal(component.match(/<figure>/g)?.length, 1, "every space uses the same card markup");
  assert.doesNotMatch(component, /col-span|row-span|lg:pt-|md:pt-|<dl|<dt|<dd/, "no featured VIP block or staggered layout");
  assert.match(page, /t\.raw\("careSpaces"\)/);
  assert.match(page, /directorPersonData/);
  assert.match(page, /generateMetadata/);
});

test("equal-weight cards interleave all eight rooms and preserve the three VIP features without a separate panel", async () => {
  for (const locale of ["ko", "en", "ja", "zh"]) {
    const messages = JSON.parse(await fs.readFile(path.join(root, "messages", `${locale}.json`), "utf8"));
    const source = messages.v2.about;
    const gallery: ClinicSpaceGalleryContent = {
      kicker: source.spaceKicker,
      titleLead: source.spaceTitleLead,
      titleAccent: source.spaceTitleAccent,
      description: source.spaceDesc,
      spaces: source.spaces,
    };
    const items = getClinicSpaceGalleryItems(gallery, source.careSpaces);
    assert.deepEqual(items.map(item => item.id), ["lounge", "corridor", "vip", "care", "callBell", "powder", "couple", "treatment"]);
    assert.equal(new Set(items.map(item => item.image.src)).size, 8);
    for (const item of items) {
      assert.ok(item.title.trim());
      assert.ok(item.imageAlt.trim());
      assert.match(item.image.objectPosition, /^\d+% \d+%$/);
    }
    const vip = items.find(item => item.id === "vip")!;
    for (const feature of source.careSpaces.vip.features) assert.ok(vip.description?.includes(feature.title));
    assert.equal(items.find(item => item.id === "callBell")?.description, source.careSpaces.callBell.description);
    assert.equal(items.find(item => item.id === "couple")?.description, source.careSpaces.couple.description);
    assert.throws(() => getClinicSpaceGalleryItems({ ...gallery, spaces: gallery.spaces.slice(0, 4) }, source.careSpaces), /five localized/);
  }
});
