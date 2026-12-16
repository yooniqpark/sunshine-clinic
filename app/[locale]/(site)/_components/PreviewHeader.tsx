"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from 'next/navigation';
import { MenuIcon, CloseIcon } from "@/components/icons";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { HOME_CLOSING_COLORS, HOME_CLOSING_EVENT, type HomeClosingPhase } from "@/lib/home-closing";
import { conciergeIntersectsHeader, resolveHomeHeaderSurface } from "@/lib/ai-concierge-header";

type SubItem = { label: string; href: string; sub?: string };
type Column = { title: string; href?: string; items: SubItem[] };
type NavItem =
  | { key: string; label: string; href: string; children?: undefined }
  | { key: string; label: string; href: string; children: Column[] };

export function PreviewHeader() {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState<string | null>(null);
  const t = useTranslations("v2.header");
  const tBrand = useTranslations("brand");
  const locale = useLocale();
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  // ko 외 로케일은 메뉴 라벨이 길어 데스크톱 네비를 축소해 겹침·줄바꿈 방지
  const compact = locale !== "ko";
  const navItemSize = compact
    ? "px-2 py-2 text-[13px]"
    : "px-2.5 py-2 text-[15px]";

  const [scrolled, setScrolled] = useState(false);
  const [closingPhase, setClosingPhase] = useState<HomeClosingPhase>("paper");
  const [conciergeAtHeader, setConciergeAtHeader] = useState(false);
  const [mediaAtHeader, setMediaAtHeader] = useState(false);
  const [equipmentAtHeader, setEquipmentAtHeader] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onPhase = (event: Event) => {
      const phase = (event as CustomEvent<HomeClosingPhase>).detail;
      if (phase === "paper" || phase === "care" || phase === "contact") setClosingPhase(phase);
    };
    window.addEventListener(HOME_CLOSING_EVENT, onPhase);
    return () => window.removeEventListener(HOME_CLOSING_EVENT, onPhase);
  }, []);

  useEffect(() => {
    const section = document.querySelector<HTMLElement>("[data-ai-concierge]");
    const mediaSection = document.getElementById("sunshine-on-air");
    const equipmentSection = document.getElementById("signature-selection");
    const header = headerRef.current;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = section?.getBoundingClientRect();
      const mediaRect = mediaSection?.getBoundingClientRect();
      const equipmentRect = equipmentSection?.getBoundingClientRect();
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
      setConciergeAtHeader(Boolean(rect && header && conciergeIntersectsHeader({
        sectionTop: rect.top,
        sectionBottom: rect.bottom,
        headerBottom,
      })));
      setMediaAtHeader(Boolean(mediaRect && header && conciergeIntersectsHeader({
        sectionTop: mediaRect.top,
        sectionBottom: mediaRect.bottom,
        headerBottom,
      })));
      setEquipmentAtHeader(Boolean(equipmentRect && header && conciergeIntersectsHeader({
        sectionTop: equipmentRect.top,
        sectionBottom: equipmentRect.bottom,
        headerBottom,
      })));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    if (section) observer.observe(section);
    if (mediaSection) observer.observe(mediaSection);
    if (equipmentSection) observer.observe(equipmentSection);
    if (header) observer.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("pageshow", schedule);
    window.addEventListener("hashchange", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [pathname]);

  // 최상단: 투명 + 크림 텍스트 / 스크롤 후: 크림 배경 + 다크 텍스트
  const solid = scrolled || open || pathname.includes('/journal');
  const surface = resolveHomeHeaderSurface({
    pathname, menuOpen: open, conciergeAtHeader, mediaAtHeader, equipmentAtHeader, closingPhase,
  });
  const concierge = surface === "concierge";
  const media = surface === "media";
  const equipment = surface === "equipment";
  const closing = surface === "care" || surface === "contact";
  const darkSurface = closing || concierge || media;
  const lightText = darkSurface || !solid;
  const nameColor = lightText ? "text-cream drop-shadow-md" : "text-ink";
  const subColor = lightText ? "text-cream/80 drop-shadow" : "text-ink-soft/80";
  const linkColor = lightText ? "text-cream drop-shadow-md" : "text-ink";

  const subMenu = (slug: string) =>
    (t.raw(`subMenus.${slug}`) as SubItem[]) ?? [];

  const NAV: NavItem[] = [
    {
      key: "about",
      label: t("nav.about"),
      href: "/about",
      children: [{ title: t("cols.about"), items: subMenu("about") }],
    },
    {
      key: "lifting",
      label: t("cols.lifting"),
      href: "/treatments/lifting",
      children: [{ title: t("cols.lifting"), items: subMenu("lifting") }],
    },
    {
      key: "antiAging",
      label: t("cols.antiAging"),
      href: "/treatments/anti-aging",
      children: [{ title: t("cols.antiAging"), items: subMenu("anti-aging") }],
    },
    {
      key: "whitening",
      label: t("cols.whitening"),
      href: "/treatments/whitening",
      children: [{ title: t("cols.whitening"), items: subMenu("whitening") }],
    },
    {
      key: "acne",
      label: t("cols.acne"),
      href: "/treatments/acne",
      children: [{ title: t("cols.acne"), items: subMenu("acne") }],
    },
    {
      key: "skinDisease",
      label: t("cols.skinDisease"),
      href: "/treatments/skin-disease",
      children: [{ title: t("cols.skinDisease"), items: subMenu("skin-disease") }],
    },
    {
      key: "community",
      label: t("nav.community"),
      href: "/community/notices",
      children: [
        {
          title: t("cols.community"),
          items: [
            ...(locale === 'ko' ? [{ label: '닥터스 블로그', href: '/journal' }] : []),
            { label: t("items.notices"), href: "/community/notices" },
            { label: t("items.events"), href: "/community/events" },
            { label: t("items.prices"), href: "/community/prices" },
          ],
        },
      ],
    },
  ];

  return (
    <header
      ref={headerRef}
      data-site-header
      data-concierge-tone={concierge ? locale : undefined}
      data-media-tone={media ? "on-air" : undefined}
      data-equipment-tone={equipment ? "signature" : undefined}
      data-closing-tone={closing ? surface : undefined}
      style={concierge || media
        ? {
            backgroundColor: media ? "var(--home-media-surface)" : "var(--ai-concierge-surface)",
            color: media ? "#f8f2e9" : "var(--ai-concierge-foreground)",
            "--color-cream": "var(--sunshine-cream)",
            "--color-ink": "var(--sunshine-ink)",
            "--color-ink-soft": "var(--sunshine-ink-soft)",
            "--color-brand": "var(--sunshine-brand)",
            "--color-brand-dark": "var(--sunshine-brand-dark)",
            "--color-brand-soft": "var(--sunshine-brand-soft)",
          } as CSSProperties
        : equipment ? { backgroundColor: "var(--home-equipment-surface)" }
        : closing ? { backgroundColor: HOME_CLOSING_COLORS[surface] } : undefined}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        darkSurface
          ? "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-center after:scale-y-50 after:bg-cream/15"
          : solid
          ? "bg-cream/85 backdrop-blur-lg after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-center after:scale-y-50 after:bg-ink/15"
          : "bg-transparent after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-center after:scale-y-50 after:bg-cream/25"
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 xl:h-28 xl:px-8">
        <Link
          prefetch={false}
          href="/home"
          onClick={() => setOpen(false)}
          className="group flex shrink-0 items-center gap-3"
        >
          <Image
            src="/logo-mark.svg"
            alt=""
            width={64}
            height={64}
            className={`h-12 w-12 -translate-y-[3px] object-contain xl:h-16 xl:w-16 ${darkSurface ? "brightness-0 invert" : ""}`}
          />
          <div className="flex flex-col leading-none">
            <span
              className={`font-serif text-xl font-normal tracking-tight transition xl:text-[26px] ${nameColor}`}
            >
              {tBrand("name")}
            </span>
            <span
              className={`-mt-1 pl-[0.24em] text-center font-serif text-[11px] font-normal uppercase tracking-[0.24em] transition xl:-mt-1.5 xl:text-[13px] ${subColor}`}
            >
              {tBrand("label")}
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 xl:flex">
          {NAV.map((item) => (
            <div
              key={item.key}
              className="relative"
              onMouseEnter={() => setHovered(item.key)}
              onMouseLeave={() => setHovered(null)}
            >
              {item.children ? (
                <span
                  className={`flex cursor-default items-center gap-1 whitespace-nowrap rounded-full font-medium transition ${navItemSize} ${linkColor}`}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  prefetch={false}
                  href={item.href}
                  className={`flex items-center gap-1 whitespace-nowrap rounded-full font-medium transition ${lightText ? "hover:text-cream/80" : "hover:text-brand-dark"} ${navItemSize} ${linkColor}`}
                >
                  {item.label}
                </Link>
              )}

              {/* Per-item dropdown (narrow, positioned under the nav item) */}
              {item.children && (
                <div
                  className={`absolute left-1/2 top-full z-40 -translate-x-1/2 pt-2 transition-all duration-200 ${
                    hovered === item.key
                      ? "visible translate-y-0 opacity-100"
                      : "pointer-events-none invisible -translate-y-1 opacity-0"
                  }`}
                >
                  <div className="min-w-[240px] overflow-hidden rounded-2xl border border-line bg-white/98 p-2 shadow-xl shadow-ink/15 backdrop-blur">
                    {item.children.flatMap((col) =>
                      col.items.map((c, idx) => (
                        <Link
                          prefetch={false}
                          key={`${c.href}-${idx}`}
                          href={c.href}
                          onClick={() => setHovered(null)}
                          className="group block rounded-xl px-3 py-2.5 transition hover:bg-brand/10"
                        >
                          <span className="block text-[15px] font-medium text-ink transition group-hover:text-brand-dark">
                            {c.label}
                          </span>
                          {c.sub && (
                            <span className="mt-0.5 block text-[10px] tracking-[0.15em] text-ink-soft">
                              {c.sub}
                            </span>
                          )}
                        </Link>
                      )),
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
          <div className={`flex items-center ${compact ? "ml-1.5 gap-2" : "ml-3 gap-3"}`}>
            <LanguageSwitcher tone={lightText ? "dark" : "light"} />
            <Link
              prefetch={false}
              href="/home#book"
              className={`whitespace-nowrap rounded-full py-2 text-xs font-semibold transition ${darkSurface ? "bg-cream text-ink hover:bg-brand-soft" : "bg-ink text-cream hover:bg-brand-dark"} ${compact ? "px-3.5" : "px-5"}`}
            >
              {t("ctaBook")}
            </Link>
          </div>
        </nav>

        {/* Mobile: language + toggle */}
        <div className="flex items-center gap-3 xl:hidden">
          <LanguageSwitcher variant="compact" tone={lightText ? "dark" : "light"} />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className={`grid h-11 w-11 place-items-center rounded-full border transition ${
              lightText ? "border-cream/40 text-cream" : "border-line text-ink"
            }`}
            aria-label={open ? t("menuClose") : t("menuOpen")}
          >
            {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <>
          <div
            className="fixed inset-0 top-20 z-30 bg-ink/50 backdrop-blur-sm xl:hidden"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-x-0 top-20 z-40 max-h-[calc(100vh-5rem)] overflow-y-auto border-b border-line bg-cream shadow-xl shadow-ink/15 xl:hidden">
            <nav className="mx-auto max-w-7xl px-5 py-3">
              {NAV.map((item) => {
                const isExpanded = mobileOpen === item.key;
                return (
                  <div key={item.key} className="border-b border-line/60 last:border-0">
                    {item.children ? (
                      <>
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setMobileOpen((v) => (v === item.key ? null : item.key))
                          }
                          className="relative flex w-full items-center justify-start px-3 py-3.5 text-left text-[17px] font-semibold transition"
                        >
                          <span
                            className={`relative inline-block pb-0.5 transition ${
                              isExpanded ? "text-brand-dark" : "text-ink"
                            }`}
                          >
                            {item.label}
                            <span
                              aria-hidden
                              className={`absolute inset-x-0 -bottom-0.5 h-[2px] origin-left rounded-full bg-brand transition-transform duration-300 ${
                                isExpanded ? "scale-x-100" : "scale-x-0"
                              }`}
                            />
                          </span>
                        </button>
                        {isExpanded && (
                          <div className="space-y-1 pb-3 pl-1">
                            {item.children.map((col) => (
                              <div key={col.title}>
                                {col.href && (
                                  <Link
                                    prefetch={false}
                                    href={col.href}
                                    onClick={() => {
                                      setOpen(false);
                                      setMobileOpen(null);
                                    }}
                                    className="block rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-dark active:bg-brand/10"
                                  >
                                    {col.title} →
                                  </Link>
                                )}
                                {col.items.map((c, idx) => (
                                  <Link
                                    prefetch={false}
                                    key={`${c.href}-${idx}`}
                                    href={c.href}
                                    onClick={() => {
                                      setOpen(false);
                                      setMobileOpen(null);
                                    }}
                                    className="block rounded-lg px-5 py-2 text-sm text-ink-soft transition hover:text-brand-dark active:bg-brand/10 active:text-brand-dark"
                                  >
                                    {c.label}
                                  </Link>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <Link
                        prefetch={false}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="block rounded-xl px-3 py-3.5 text-[17px] font-semibold text-ink transition hover:text-brand-dark active:bg-brand/10"
                      >
                        {item.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        </>
      )}
    </header>
  );
}
