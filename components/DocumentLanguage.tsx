"use client";

import { useEffect } from "react";
import { routing } from "@/i18n/routing";

/** The shared root layout persists when the public locale changes client-side. */
export function DocumentLanguage({ locale }: { locale: string }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    return () => {
      document.documentElement.lang = routing.defaultLocale;
    };
  }, [locale]);
  return null;
}
