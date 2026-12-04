import data from "@/content/patient-reviews.json";

export const REVIEW_LOCALES = ["ko", "en", "ja", "zh"] as const;
export type ReviewLocale = typeof REVIEW_LOCALES[number];
export type ReviewPlatform = "naver" | "kakao";

export type PatientReviewRecord = {
  id: string;
  clinic: "sunshine";
  platform: ReviewPlatform;
  author: string;
  date: string;
  dateKind: "visit" | "posted";
  text: Partial<Record<ReviewLocale, string>>;
  sourceReference: string;
  sourceVerified: boolean;
  excerpt?: boolean;
  consentConfirmed: boolean;
  publicationApproved: boolean;
};

export type PatientReview = Pick<PatientReviewRecord, "id" | "platform" | "date" | "dateKind"> & {
  authorLabel: string;
  text: string;
  excerpt: boolean;
};

export function reviewLocale(locale: string): ReviewLocale {
  return REVIEW_LOCALES.includes(locale as ReviewLocale) ? locale as ReviewLocale : "ko";
}

/** Only clinic-approved, attributable material with confirmed reuse consent is public. */
export function selectPatientReviews(records: readonly PatientReviewRecord[], localeInput: string, options: { sourcePreview?: boolean } = {}): PatientReview[] {
  const locale = reviewLocale(localeInput);
  const ids = new Set<string>();
  return records.flatMap(record => {
    const text = record.text?.[locale]?.trim();
    if (record.clinic !== "sunshine" || !["naver", "kakao"].includes(record.platform) ||
      record.sourceVerified !== true ||
      (!options.sourcePreview && (record.publicationApproved !== true || record.consentConfirmed !== true)) ||
      !record.sourceReference?.trim() || !record.id?.trim() || ids.has(record.id) ||
      !record.author?.trim() || !text || text.length > 3000 ||
      !["visit", "posted"].includes(record.dateKind) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(record.date) ||
      !Number.isFinite(Date.parse(record.date)) ||
      new Date(record.date).toISOString().slice(0, 10) !== record.date ||
      (locale !== "ko" && /[가-힣]/.test(text))) return [];
    ids.add(record.id);
    return [{
      id: record.id, platform: record.platform, date: record.date, dateKind: record.dateKind,
      authorLabel: `${Array.from(record.author.trim())[0]}***`, text, excerpt: record.excerpt === true,
    }];
  });
}

export function getPatientReviews(locale: string, sourcePreview = false) {
  if (data.schemaVersion !== 1 || data.clinic !== "sunshine") return [];
  return selectPatientReviews(data.reviews as PatientReviewRecord[], locale, { sourcePreview });
}

export const PATIENT_REVIEW_COPY = {
  ko: {
    title: "방문하신 분들의 이야기",
    description: "선샤인에서의 시간을 전해주신 네이버·카카오 후기",
    note: "개인의 경험을 담은 후기이며, 진료 결과를 보장하지 않습니다.",
    platform: { naver: "네이버", kakao: "카카오맵" },
    date: { visit: "방문", posted: "작성" },
    controls: { previous: "이전 후기", next: "다음 후기", pause: "자동 넘김 멈추기", play: "자동 넘김 시작하기", carousel: "방문 후기 슬라이드" },
    previewLabel: "디자인 미리보기 · 실제 후기 아님",
    sourcePreviewLabel: "실제 원문 확인본 · 운영 게시 승인 전 미리보기",
    excerptLabel: "후기 일부",
    previewTitle: "후기 원문 등록 대기",
    previewText: "동의받은 실제 후기 본문을 이 카드에 표시합니다.\n작성자와 날짜도 원문을 확인한 뒤 함께 넣습니다.",
  },
  en: {
    title: "Words from our visitors",
    description: "Experiences at Sunshine, shared on Naver and Kakao Map",
    note: "Reviews reflect individual experiences and do not guarantee treatment outcomes.",
    platform: { naver: "Naver", kakao: "Kakao Map" },
    date: { visit: "Visited", posted: "Posted" },
    controls: { previous: "Previous review", next: "Next review", pause: "Pause automatic slides", play: "Start automatic slides", carousel: "Visitor review carousel" },
    previewLabel: "Design preview · not a real review",
    sourcePreviewLabel: "Verified source excerpts · preview before publication approval",
    excerptLabel: "Excerpt · translated",
    previewTitle: "Awaiting original review",
    previewText: "An actual review with reuse consent will appear here.\nThe author and date will be checked against the source.",
  },
  ja: {
    title: "ご来院された方の声",
    description: "Naver・Kakao Mapに寄せられたサンシャインでの体験",
    note: "個人の体験に基づく感想であり、診療結果を保証するものではありません。",
    platform: { naver: "Naver", kakao: "Kakao Map" },
    date: { visit: "来院", posted: "投稿" },
    controls: { previous: "前の口コミ", next: "次の口コミ", pause: "自動送りを停止", play: "自動送りを開始", carousel: "来院者の口コミスライド" },
    previewLabel: "デザインプレビュー・実際の口コミではありません",
    sourcePreviewLabel: "原文確認済みの抜粋・公開承認前のプレビュー",
    excerptLabel: "一部抜粋・翻訳",
    previewTitle: "口コミ原文の登録待ち",
    previewText: "再掲載の同意を得た実際の口コミを表示します。\n投稿者と日付も原文で確認して掲載します。",
  },
  zh: {
    title: "来访者的分享",
    description: "发布在Naver与Kakao Map上的Sunshine就诊体验",
    note: "评价仅反映个人体验，并不保证诊疗效果。",
    platform: { naver: "Naver", kakao: "Kakao Map" },
    date: { visit: "到访", posted: "发布" },
    controls: { previous: "上一条评价", next: "下一条评价", pause: "暂停自动切换", play: "开始自动切换", carousel: "来访者评价轮播" },
    previewLabel: "设计预览 · 非真实评价",
    sourcePreviewLabel: "已核对原文的节选 · 发布审核前预览",
    excerptLabel: "节选·译文",
    previewTitle: "等待登记评价原文",
    previewText: "取得转载同意的真实评价将在此展示。\n作者和日期也会核对原文后再刊登。",
  },
} as const;
