// Generate: FFMPEG_PATH=/path/to/ffmpeg node scripts/optimize-home-media.mjs
// CI validates committed derivatives without installing a video encoder.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../public/clinic/", import.meta.url);
const check = process.argv.includes("--check");
assert.ok(process.argv.slice(2).every(arg => arg === "--check"));
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const original = await readFile(new URL("hero.mp4", root));
const poster = await readFile(new URL("hero-panorama.jpg", root));
assert.equal(sha256(original), "690b2716d513c640063ddf1d694fef3150e74786607f58ac700ae6e755eba51f", "Review source changes; never silently replace the approved video");
assert.equal(sha256(poster), "7fd89485d2b37e3f5afbaa33e762bc7ca7138d322f59026b915fdea5405cd65d");

function boxes(buffer, start = 0, end = buffer.length) {
  const result = [];
  for (let offset = start; offset + 8 <= end;) {
    let size = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const header = size === 1 ? 16 : 8;
    if (size === 1) size = Number(buffer.readBigUInt64BE(offset + 8));
    if (size === 0) size = end - offset;
    assert.ok(size >= header && offset + size <= end, "Invalid MP4 box");
    result.push({ type, start: offset, payload: offset + header, end: offset + size });
    offset += size;
  }
  return result;
}

function videoInfo(bytes) {
  const top = boxes(bytes);
  const movie = top.find(box => box.type === "moov");
  assert.ok(movie);
  assert.ok(movie.start < top.find(box => box.type === "mdat").start, "MP4 must use fast-start playback");
  const movieBoxes = boxes(bytes, movie.payload, movie.end);
  const tracks = movieBoxes.filter(box => box.type === "trak");
  assert.equal(tracks.length, 1, "Decorative video must not retain audio tracks");
  const track = tracks[0];
  const header = boxes(bytes, track.payload, track.end).find(box => box.type === "tkhd");
  const mvhd = movieBoxes.find(box => box.type === "mvhd");
  assert.equal(bytes[mvhd.payload], 0);
  return {
    width: bytes.readUInt32BE(header.end - 8) / 65536,
    height: bytes.readUInt32BE(header.end - 4) / 65536,
    duration: bytes.readUInt32BE(mvhd.payload + 16) / bytes.readUInt32BE(mvhd.payload + 12),
  };
}

const results = [];
for (const [width, height] of [[2400, 1060], [1920, 848]]) {
  const target = new URL(`hero-${width}-v1.mp4`, root);
  if (!check) {
    const command = process.env.FFMPEG_PATH || "ffmpeg";
    const result = spawnSync(command, ["-hide_banner", "-loglevel", "error", "-n",
      "-i", fileURLToPath(new URL("hero.mp4", root)), "-map", "0:v:0", "-an", "-sn", "-dn",
      "-vf", `scale=${width}:-2:flags=lanczos`, "-c:v", "libx264", "-preset", "slow", "-crf", "22",
      "-threads", "2", "-pix_fmt", "yuv420p", "-map_metadata", "-1", "-movflags", "+faststart",
      fileURLToPath(target)], { stdio: "inherit" });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, "Video generation failed; original remains untouched");
  }
  const bytes = await readFile(target);
  const info = videoInfo(bytes);
  assert.equal(info.width, width);
  assert.equal(info.height, height);
  assert.ok(Math.abs(info.duration - 13.042) < 0.05, "Preserve all original footage and playback speed");
  assert.ok(bytes.length < original.length * 0.45, "Video must save at least 55% of transfer bytes");
  results.push({ file: fileURLToPath(target).split("/").pop(), bytes: bytes.length, ...info,
    savedPercent: Number(((1 - bytes.length / original.length) * 100).toFixed(2)) });
}

const posterTarget = new URL("hero-poster-v1.webp", root);
if (!check) await writeFile(posterTarget, await sharp(poster).keepIccProfile().webp({ quality: 90, effort: 6, smartSubsample: true }).toBuffer());
const posterBytes = await readFile(posterTarget);
const metadata = await sharp(posterBytes).metadata();
assert.equal(metadata.width, 2400);
assert.equal(metadata.height, 1061);
assert.equal(metadata.format, "webp");
assert.ok(posterBytes.length < poster.length * 0.15);
assert.equal(sha256(await readFile(new URL("hero.mp4", root))), sha256(original));
assert.equal(sha256(await readFile(new URL("hero-panorama.jpg", root))), sha256(poster));
console.log(JSON.stringify({ mode: check ? "check" : "generate", video: results,
  poster: { bytes: posterBytes.length, savedPercent: Number(((1 - posterBytes.length / poster.length) * 100).toFixed(2)) } }, null, 2));
