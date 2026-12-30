/** The scheduled home greeting is independent of the unpublished admin draft. */
export const NEW_YEAR_GREETING_SLUG = "new-year-greeting-2027";
export const NEW_YEAR_GREETING_MANAGED_SLUG = "managed-new-year-greeting-2027";
export const NEW_YEAR_GREETING_POPUP_ID = "new-year-greeting-2027-week-v1";
export const NEW_YEAR_GREETING_POSTER = "/events/new-year-greeting-2027-v2.webp";
export const NEW_YEAR_GREETING_POSTER_SIZE = { width: 861, height: 1152 } as const;
export const NEW_YEAR_GREETING_STARTS_AT = "2027-01-01T00:00:00+09:00";
export const NEW_YEAR_GREETING_ENDS_AT = "2027-01-08T00:00:00+09:00";

/** January 1–7 inclusive in Korea, independent of the visitor's timezone. */
export function isNewYearGreetingActive(date = new Date()) {
  return date.getTime() >= Date.parse(NEW_YEAR_GREETING_STARTS_AT)
    && date.getTime() < Date.parse(NEW_YEAR_GREETING_ENDS_AT);
}

/** Recheck at each boundary without a polling interval or build-time date. */
export function nextNewYearGreetingBoundary(date = new Date()): number | null {
  return [NEW_YEAR_GREETING_STARTS_AT, NEW_YEAR_GREETING_ENDS_AT]
    .map(value => Date.parse(value)).find(value => value > date.getTime()) ?? null;
}

const copy = {
  ko: {
    title: "2027 선샤인 새해 인사",
    intro: "2027년, 희망찬 새해가 밝았습니다.",
    body: [
      "지난 2026년, 선샤인의원을 믿고 찾아주시고 따뜻한 응원을 보내주신 모든 분께 진심으로 감사드립니다.",
      "2027년에도 처음의 마음을 잊지 않고, 한 분 한 분의 작은 고민에도 귀 기울이며 세심한 진료와 따뜻한 진심으로 함께하겠습니다.",
      "새해에는 소중한 사람들과 건강하게 함께하며, 걱정보다는 설렘이, 아쉬움보다는 기쁨이 가득한 한 해가 되시기를 기원합니다.",
      "2027년, 여러분의 모든 날이 따뜻한 햇살처럼 빛나기를 바랍니다. 새해 복 많이 받으세요.",
      "감사와 진심을 담아, 선샤인의원 대표원장 김병현 드림",
    ],
  },
  en: {
    title: "New Year Greetings from Sunshine · 2027",
    intro: "A hopeful new year has begun.",
    body: [
      "Thank you to everyone who visited Sunshine Clinic and supported us throughout 2026.",
      "In 2027, we will continue to listen carefully to each person's concerns and offer attentive care with sincerity.",
      "May the new year bring health and happy moments with your loved ones. We hope every day shines like warm sunshine.",
      "With gratitude, Dr. Kim Byung-hyun, Director of Sunshine Clinic. Happy New Year.",
    ],
  },
  ja: {
    title: "サンシャインより新年のご挨拶 · 2027",
    intro: "希望に満ちた新しい年が始まりました。",
    body: [
      "2026年、サンシャイン医院を信頼してご来院くださり、温かい応援をお寄せくださった皆さまに心より感謝申し上げます。",
      "2027年も初心を忘れず、お一人おひとりのお悩みに耳を傾け、丁寧な診療と真心で寄り添ってまいります。",
      "大切な方々と健やかで喜びに満ちた一年を過ごされますように。皆さまの毎日が温かな日差しのように輝くことを願っております。",
      "感謝を込めて、サンシャイン医院 代表院長 キム・ビョンヒョン。新年おめでとうございます。",
    ],
  },
  zh: {
    title: "Sunshine 新年问候 · 2027",
    intro: "充满希望的新一年已经到来。",
    body: [
      "衷心感谢所有在2026年信任并到访Sunshine诊所、给予我们温暖支持的朋友。",
      "2027年，我们将不忘初心，认真倾听每一位的细微困扰，以细致的诊疗和温暖的真心与您同行。",
      "愿您与珍爱的人健康相伴，度过充满期待和喜悦的一年。愿每一天都如温暖阳光般闪耀。",
      "怀着感恩与真心，Sunshine诊所代表院长金炳贤敬上。新年快乐。",
    ],
  },
};

export function newYearGreetingCopy(locale: string) {
  return copy[locale === "en" || locale === "ja" || locale === "zh" ? locale : "ko"];
}

export function getNewYearGreetingSeed() {
  return {
    slug: NEW_YEAR_GREETING_MANAGED_SLUG, tag: "NEW YEAR GREETING", title: copy.ko.title,
    period: "2027 NEW YEAR", desc: copy.ko.intro, body: copy.ko.body.join("\n\n"),
    bgColor: "#f6f3ed", photoUrl: "", bannerFocus: "center",
    templateData: null, published: false, sortIndex: -4,
    startsAt: "2026-12-27T15:00:00.000Z", endsAt: "2027-01-31T14:59:59.999Z",
    translations: (["en", "ja", "zh"] as const).map(locale => ({
      locale, title: copy[locale].title, desc: copy[locale].intro, body: copy[locale].body.join("\n\n"),
    })),
  };
}
