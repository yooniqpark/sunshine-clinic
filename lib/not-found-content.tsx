import { clinicConfig } from "../clinic.config";
import { publicLocalePath } from "./site-seo";

const copy = {
  ko: { title: "페이지를 찾을 수 없습니다", description: "주소가 변경되었거나 존재하지 않는 페이지입니다. 아래 메뉴에서 필요한 정보를 확인해 주세요.", home: "홈으로", about: "병원 소개", care: "진료 안내", events: "이벤트" },
  en: { title: "Page not found", description: "This page may have moved or the address may be incorrect. Use the links below to find the information you need.", home: "Home", about: "About the clinic", care: "Treatments", events: "Events" },
  ja: { title: "ページが見つかりません", description: "ページが移動したか、アドレスが正しくない可能性があります。下のメニューからご確認ください。", home: "ホーム", about: "医院紹介", care: "診療案内", events: "イベント" },
  zh: { title: "找不到页面", description: "页面可能已移动，或地址不正确。请通过下方菜单查找所需信息。", home: "首页", about: "医院介绍", care: "诊疗项目", events: "活动" },
};

export function NotFoundContent({ locale = "ko" }: { locale?: string }) {
  const language = Object.hasOwn(copy, locale) ? locale as keyof typeof copy : "ko";
  const text = copy[language];
  const links = [["/home", text.home], ["/about", text.about], ["/treatments/lifting", text.care], ["/community/events", text.events]];
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col justify-center px-6 py-24 text-ink" aria-labelledby="not-found-title">
      <p className="text-xs font-semibold tracking-[0.25em] text-brand-dark">SUNSHINE CLINIC</p>
      <p className="mt-8 font-serif text-6xl text-brand-dark" aria-hidden="true">404</p>
      <h1 id="not-found-title" className="mt-5 text-3xl font-medium">{text.title}</h1>
      <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft">{text.description}</p>
      <nav className="mt-10 flex flex-wrap gap-3" aria-label={text.title}>
        {links.map(([href, label]) => <a key={href} href={publicLocalePath(language, href)} className="rounded-full border border-line px-5 py-3 text-sm transition-colors hover:border-brand-dark hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-dark">{label}</a>)}
      </nav>
      <p className="mt-12 text-sm text-ink-soft">{language === "ko" ? clinicConfig.name : clinicConfig.brand}</p>
    </section>
  );
}
