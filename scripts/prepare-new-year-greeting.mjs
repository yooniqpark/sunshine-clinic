// Preserve the inspected, user-supplied greeting exactly; never regenerate its text or portrait.
// node scripts/prepare-new-year-greeting.mjs /absolute/path/to/approved.png sha256
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const [inputPath, expected] = process.argv.slice(2);
assert.ok(process.argv.length === 4 && inputPath && /^[a-f0-9]{64}$/.test(expected), "Supply the inspected source and its SHA-256");
const original = await readFile(inputPath);
assert.equal(createHash("sha256").update(original).digest("hex"), expected, "The source changed after inspection");
const input = await sharp(original).metadata();
assert.equal(input.width, 861);
assert.equal(input.height, 1152);
const output = await sharp(original).autoOrient().keepIccProfile()
  .webp({ lossless: true, effort: 6 }).toBuffer();
const metadata = await sharp(output).metadata();
assert.equal(metadata.width, input.width);
assert.equal(metadata.height, input.height);
assert.equal(metadata.exif, undefined);
assert.ok(output.length < 600_000, "Keep the lossless greeting below 600KB");
await writeFile(new URL("../public/events/new-year-greeting-2027-v2.webp", import.meta.url), output);
console.log(JSON.stringify({ width: metadata.width, height: metadata.height, bytes: output.length,
  sha256: createHash("sha256").update(output).digest("hex"), sourceBytes: original.length }));
