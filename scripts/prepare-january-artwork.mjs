// Pin the inspected source so a same-name Desktop replacement cannot be published by accident.
// node scripts/prepare-january-artwork.mjs /absolute/path/to/approved-yellow-image.png sha256
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const inputPath = process.argv[2];
const expected = process.argv[3];
assert.ok(inputPath && process.argv.length === 4 && /^[a-f0-9]{64}$/.test(expected), "Supply the inspected yellow artwork path and its SHA-256");
const original = await readFile(inputPath);
assert.equal(createHash("sha256").update(original).digest("hex"), expected, "The source changed after inspection");
const input = await sharp(original).metadata();
assert.ok(input.width > 0 && input.height > 0, "Use a decodable supplied image");
// The owner approved a small screenshot; never fabricate resolution by enlarging it.
const output = await sharp(original).autoOrient().resize({ width: 1200, withoutEnlargement: true })
  .keepIccProfile().webp({ quality: 90, effort: 6, smartSubsample: true }).toBuffer();
const metadata = await sharp(output).metadata();
assert.equal(metadata.exif, undefined, "Do not publish location or source EXIF");
assert.ok(Math.abs(metadata.width / metadata.height - input.width / input.height) < 0.001, "Preserve the complete frame");
assert.ok(output.length < 350_000, "Keep the event artwork below 350KB");
await writeFile(new URL("../public/events/new-year-sunrise-2027-v2.webp", import.meta.url), output);
console.log(JSON.stringify({ width: metadata.width, height: metadata.height, bytes: output.length,
  sourceBytes: original.length, reductionPercent: Math.round((1 - output.length / original.length) * 100) }));
