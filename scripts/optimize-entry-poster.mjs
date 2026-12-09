// Extract the existing video at exactly 3s; no redraw, crop, retouch or generated content.
// Regeneration requires installed Chrome; --check needs no browser or video encoder.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

assert.ok(process.argv.slice(2).every(arg => arg === "--check"));
const check = process.argv.includes("--check");
const source = new URL("../public/splash.webm", import.meta.url);
const legacyPoster = new URL("../public/splash.jpg", import.meta.url);
const target = new URL("../public/splash-poster-v1.webp", import.meta.url);
const original = await readFile(source), legacy = await readFile(legacyPoster);
const frameSeconds = 3;
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
assert.equal(hash(original), "496f4b7cdea86980848e5e2e860a2d4f87c4fba45c19961b974533967a8512fa", "Review changes to the approved entry video");
assert.equal(hash(legacy), "0eaaf2e2574a8dcfd2f66dc5d41e3cee7d1d2ca908a7d38b1cf90bbff3b84092", "Retain the original legacy poster unchanged");
if (!check) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage();
    const png = await page.evaluate(async ({ base64, frameSeconds }) => {
      const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "video/webm" }));
      const video = document.createElement("video");
      video.muted = true; video.preload = "auto";
      try {
        await new Promise((resolve, reject) => {
          video.onloadeddata = resolve;
          video.onerror = () => reject(new Error("Could not decode the approved entry video"));
          video.src = url; video.load();
        });
        if (!(video.duration > frameSeconds) || video.videoWidth / video.videoHeight !== 16 / 9) throw new Error("Unexpected approved entry framing or duration");
        await new Promise(resolve => { video.onseeked = resolve; video.currentTime = frameSeconds; });
        const canvas = document.createElement("canvas"); canvas.width = 1920; canvas.height = 1080;
        canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/png").split(",")[1];
      } finally { video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); }
    }, { base64: original.toString("base64"), frameSeconds });
    await writeFile(target, await sharp(Buffer.from(png, "base64")).webp({ quality: 90, effort: 6, smartSubsample: true }).toBuffer());
  } finally { await browser.close(); }
}
const optimized = await readFile(target), after = await sharp(optimized).metadata();
assert.equal(after.width, 1920);
assert.equal(after.height, 1080);
assert.equal(after.format, "webp");
assert.ok(optimized.length < legacy.length * 0.15, "Poster must save at least 85% versus the legacy still");
assert.equal(hash(await readFile(source)), hash(original));
assert.equal(hash(await readFile(legacyPoster)), hash(legacy));
console.log(JSON.stringify({ mode: check ? "check" : "generate", source: "splash.webm", frameSeconds, width: after.width, height: after.height, legacyPosterBytes: legacy.length, bytes: optimized.length, savedPercent: Number(((1 - optimized.length / legacy.length) * 100).toFixed(2)) }));
