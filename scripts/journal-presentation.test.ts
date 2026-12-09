import assert from "node:assert/strict";
import { test } from "node:test";
import { publicJournalHtml } from "../lib/journal-presentation";

test("hides an internal publishing appendix while preserving medical references", () => {
  const source = '<h2>주의사항</h2><p>본문 안내</p><h2>참고자료</h2><p><a href="https://example.test/reference">원문</a></p>'
    + '<h2><strong>게시 설정 (본문에 넣지 마세요)</strong></h2><table><tr><td>대표 이미지</td></tr></table><p>게시 순서: 업로드</p>';
  const output = publicJournalHtml(source, "진료 이야기");
  assert.ok(output.includes("본문 안내"));
  assert.ok(output.includes('href="https://example.test/reference"'));
  assert.ok(!output.includes("게시 설정"));
  assert.ok(!output.includes("업로드"));
  assert.ok(source.includes("게시 설정"), "stored source stays untouched");
});

test("removes isolated publishing instructions while preserving clinical tables", () => {
  const output = publicJournalHtml('<table><tr><th>회복</th><td>진료 안내</td></tr></table><p><strong>게시 순서:</strong> 파일 업로드</p><p>상담 문의</p>', "제목");
  assert.ok(output.includes("<table>"));
  assert.ok(output.includes("상담 문의"));
  assert.ok(!output.includes("파일 업로드"));
  const editorial = publicJournalHtml("<table><tr><td>검색 요약(메타 설명)</td><td>본문 분량</td></tr></table>", "제목");
  assert.ok(!editorial.includes("<table>"));
});

test("replaces the known broken service link without rewriting external sources", () => {
  for (const href of ["/care/treatments/laser-hair-removal", "https://mysunshineclinic.com/care/treatments/laser-hair-removal?source=blog"]) {
    const output = publicJournalHtml('<a href="' + href + '" target="_blank">레이저 제모 안내</a>', "제목");
    assert.ok(output.includes('href="/community/contact#treatment-inquiry"'));
    assert.ok(output.includes('title="레이저 제모 상담 문의"'));
    assert.ok(output.includes(">레이저 제모 안내</a>"));
    assert.ok(!output.includes('target="_blank"'));
  }
  const external = "https://example.test/care/treatments/laser-hair-removal";
  assert.ok(publicJournalHtml('<a href="' + external + '">참고자료</a>', "제목").includes('href="' + external + '"'));
});

test("keeps nested authored anchor content once when updating the legacy destination", () => {
  const output = publicJournalHtml('<a href="/care/treatments/laser-hair-removal"><strong>레이저</strong> <u>제모</u> <span>안내</span></a>', "제목");
  assert.equal(output, '<a href="/community/contact#treatment-inquiry" title="레이저 제모 상담 문의"><strong>레이저</strong> <u>제모</u> <span>안내</span></a>');
});

test("fills missing alt, retains media keys and respects intentional or authored alt", () => {
  const output = publicJournalHtml('<img src="/journal/id/media/0-abc"><img src="/decorative.png" alt=""><img src="/diagram.png" alt="의료진이 입력한 설명">', "보습 관리");
  assert.ok(output.includes('src="/journal/id/media/0-abc"'));
  assert.ok(output.includes('alt="보습 관리 참고 이미지 1"'));
  assert.ok(output.includes('alt=""'));
  assert.ok(output.includes('alt="의료진이 입력한 설명"'));
  assert.equal((output.match(/loading="lazy"/g) || []).length, 3);
});

test("retains document styling and strips active content and unsafe links", () => {
  const output = publicJournalHtml('<p class="docx-center"><span class="docx-color-004e82">설명</span></p><script>alert(1)</script><a href="javascript:alert(1)">잘못된 주소</a>', "제목");
  assert.ok(output.includes('class="docx-center"'));
  assert.ok(output.includes('class="docx-color-004e82"'));
  assert.ok(!output.includes("script"));
  assert.ok(!output.includes("alert(1)"));
});
