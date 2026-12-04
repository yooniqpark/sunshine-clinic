// Regenerate: node scripts/optimize-team-portrait.mjs
// Verify the committed derivative: node scripts/optimize-team-portrait.mjs --check
// Optional local byte comparison: node scripts/optimize-team-portrait.mjs --check --regenerate
// Regenerate with lockfile dependencies; encoder versions/platforms can differ.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const source = new URL("../public/team/kim.jpg", import.meta.url);
const destination = new URL("../public/team/kim-2000.webp", import.meta.url);
const originalSha256 = "f8839f012584befc3bd6b83934ffac26dde990a8b9bcd9b3e5e1ee06fc5105c3";
const targetWidth = 2000;
const quality = 90;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

assert.ok(process.argv.slice(2).every((arg) => arg === "--check" || arg === "--regenerate"), "Only --check and --regenerate are supported");
const check = process.argv.includes("--check");
const regenerate = process.argv.includes("--regenerate");
assert.ok(!regenerate || check, "Use --regenerate together with --check for a local byte comparison");
const original = await readFile(source);
assert.equal(sha256(original), originalSha256, "The retained original portrait must stay unchanged");
const input = await sharp(original).metadata();
assert.equal(input.orientation, 1, "Review EXIF orientation before changing the source portrait");
assert.equal(input.space, "srgb");
assert.ok(input.icc, "The original colour profile must be retained");

// The about page is at most ~983 CSS px before its desktop breakpoint, and
// ~533 CSS px in its max-width desktop grid. 2000px covers the former at 2x.
// Width alone preserves the entire frame; the existing page CSS controls crop.
// No crop, retouching, sharpening, or colour adjustment belongs in this pipeline.
const generated = !check || regenerate ? await sharp(original)
  .autoOrient()
  .resize({ width: targetWidth, withoutEnlargement: true })
  .keepIccProfile()
  .webp({ quality, effort: 6, smartSubsample: true })
  .toBuffer() : undefined;
const derivative = check ? await readFile(destination) : generated;
if (check && regenerate) {
  assert.ok(derivative.equals(generated), "Portrait differs from local regeneration; byte equality requires matching encoder versions and platform");
}

const output = await sharp(derivative).metadata();
const expectedWidth = Math.min(targetWidth, input.width);
assert.equal(output.format, "webp");
assert.equal(output.width, expectedWidth);
assert.equal(output.height, Math.round(input.height * expectedWidth / input.width), "Full-frame aspect ratio must be preserved within pixel rounding");
assert.ok(output.width <= input.width && output.height <= input.height, "Never enlarge the original");
assert.ok(output.orientation === undefined || output.orientation === 1, "EXIF orientation must be normalised");
assert.equal(output.exif, undefined, "Remove obsolete EXIF dimensions and orientation metadata");
assert.equal(output.space, input.space);
assert.ok(output.icc?.equals(input.icc), "Keep the original ICC profile without colour adjustment");
assert.ok(derivative.length < original.length * 0.1, "Derivative must reduce file size by at least 90%");
assert.equal(sha256(await readFile(source)), originalSha256, "Generation must not change the original");
if (!check) await writeFile(destination, derivative);

console.log(JSON.stringify({
  mode: check ? (regenerate ? "check-regenerate" : "check") : "generate",
  source: { path: "public/team/kim.jpg", width: input.width, height: input.height, bytes: original.length, sha256: originalSha256 },
  derivative: { path: "public/team/kim-2000.webp", width: output.width, height: output.height, bytes: derivative.length, sha256: sha256(derivative), quality },
  byteReductionPercent: Number(((1 - derivative.length / original.length) * 100).toFixed(2)),
  pixelReductionPercent: Number(((1 - output.width * output.height / (input.width * input.height)) * 100).toFixed(2)),
  versions: { sharp: sharp.versions.sharp, vips: sharp.versions.vips, webp: sharp.versions.webp },
}, null, 2));
