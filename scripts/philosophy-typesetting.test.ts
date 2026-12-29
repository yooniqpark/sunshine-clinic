import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getAiConciergeCopy } from "../lib/ai-concierge";

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const philosophy = read("app/[locale]/(site)/_components/PhilosophyLines.tsx");
const phraseCss = read("app/[locale]/(site)/_components/PhilosophyLines.module.css");

type Token = { w: string; suffix?: string; accent?: boolean; br?: boolean; keepWithNext?: boolean };
const tokenSource = philosophy.match(/const TOKENS_BY_LOCALE: Record<string, Token\[\]> = ([\s\S]*?);\n\nfunction renderWord/)?.[1];
assert.ok(tokenSource, "the authored localized token table is present");
const tokens = Function(`return (${tokenSource});`)() as Record<string, Token[]>;

test("only the three Korean emphasized adjective-and-noun pairs stay together", () => {
  assert.deepEqual(
    tokens.ko.flatMap((token, index) => token.keepWithNext ? [
      `${token.w} ${tokens.ko[index + 1].w}${tokens.ko[index + 1].suffix ?? ""}`,
    ] : []),
    ["필요한 진료를", "검증된 결과를", "건강한 변화를"],
  );
  for (const locale of ["en", "ja", "zh"]) {
    assert.ok(tokens[locale].every(token => !token.keepWithNext), locale);
  }
  assert.equal(
    tokens.ko.map(token => token.w + (token.suffix ?? "") + (token.br ? "\n" : " ")).join(""),
    "과잉 진료보다 필요한 진료를\n화려한 광고보다 검증된 결과를\n일시적 개선보다 건강한 변화를 ",
  );
});

test("mobile phrase grouping preserves word animation indices, suffix ink and desktop type", () => {
  assert.match(phraseCss, /@media \(max-width: 639px\) \{\s*\.phrase \{\s*display: inline-block;\s*white-space: nowrap;/);
  assert.doesNotMatch(phraseCss, /font-|color:|letter-spacing|line-height|animation|transform|opacity/);
  assert.match(philosophy, /data-wi=\{index\}/);
  assert.match(philosophy, /token\.suffix \? <span className="text-ink">\{token\.suffix\}<\/span>/);
  assert.match(philosophy, /renderWord\(tk, i\)\}\{" "\}\{renderWord\(next, i \+ 1\)/);
  assert.match(philosophy, /\(next \?\? tk\)\.br \? <br \/> : " "/);
  assert.match(philosophy, /font-title text-3xl font-normal leading-\[1\.35\] tracking-tight lg:text-\[3rem\]/);
});

test("the AI scene keeps its original spacing and centered AI CHAT after the scoped rollback", () => {
  const css = read("app/[locale]/(site)/_components/AiConcierge.module.css");
  const mobile = css.slice(css.indexOf("@media (max-width: 560px)"), css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(mobile, /\.description, \.notes \{ max-width: calc\(100% - 64px\); \}/);
  assert.match(mobile, /\.content \{ padding: 100px 24px 112px; gap: 160px; \}/);
  assert.doesNotMatch(mobile, /184px|\.section\[data-locale="ko"\] \.notes/);
  assert.match(css, /\.actions \{ display: flex; justify-content: center; width: 100%;/);
  assert.equal(getAiConciergeCopy("ko")?.disclaimer, "AI는 정보 안내와 예약 절차를 돕는 도구이며 의료진의 진료를 대신하지 않습니다.");
});

test("only mobile journal row headings get balanced wrapping", () => {
  const css = read("app/[locale]/(site)/journal/journal.module.css");
  assert.match(css, /@media\(max-width:600px\)\{[^\n]*\.row h2\{font-size:14px;text-wrap:balance\}/);
  assert.equal((css.match(/text-wrap:balance/g) ?? []).length, 1);
});
