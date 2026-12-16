import type { HomeClosingPhase } from "./home-closing";

/** A section owns the header tone only while it crosses the header's lower edge. */
export function conciergeIntersectsHeader({
  sectionTop,
  sectionBottom,
  headerBottom,
}: {
  sectionTop: number;
  sectionBottom: number;
  headerBottom: number;
}) {
  if (![sectionTop, sectionBottom, headerBottom].every(Number.isFinite)) return false;
  // Anchor scrolling and layout can land on fractional CSS pixels.
  const edge = headerBottom + 0.5;
  return headerBottom > 0 && sectionBottom > sectionTop &&
    sectionTop <= edge && sectionBottom > edge;
}

/** Keep mobile menus and non-home routes independent of scroll scene state. */
export function resolveHomeHeaderSurface({
  pathname,
  menuOpen,
  conciergeAtHeader,
  mediaAtHeader = false,
  equipmentAtHeader = false,
  closingPhase,
}: {
  pathname: string;
  menuOpen: boolean;
  conciergeAtHeader: boolean;
  mediaAtHeader?: boolean;
  equipmentAtHeader?: boolean;
  closingPhase: HomeClosingPhase;
}): "default" | "concierge" | "media" | "equipment" | "care" | "contact" {
  if (menuOpen || !/^\/(?:(?:ko|en|ja|zh)\/)?home\/?$/.test(pathname)) return "default";
  if (conciergeAtHeader) return "concierge";
  if (mediaAtHeader) return "media";
  if (equipmentAtHeader) return "equipment";
  return closingPhase === "paper" ? "default" : closingPhase;
}
