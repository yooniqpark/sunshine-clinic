import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { localeUrl } from "@yooniqpark/clinic-core/lib/seo";
import { listPublicBlogPostSummaries } from '@/lib/blog';
import { journalPostPath } from '@/lib/blog-seo';
import { pageLanguages, savedLastModified } from '@/lib/site-seo';
import { hasLocalizedSitemapRoute, STATIC_SITE_ROUTES, treatmentSitemapRoutes } from '@/lib/sitemap-routes';
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  for (const { path, changeFrequency, priority } of [...STATIC_SITE_ROUTES, ...treatmentSitemapRoutes()]) {
    const languages = pageLanguages(path, routing.locales.filter(locale => hasLocalizedSitemapRoute(locale, path)));

    entries.push({
      url: localeUrl(routing.defaultLocale, path),
      changeFrequency,
      priority,
      alternates: { languages },
    });
  }

  const journalPosts = await listPublicBlogPostSummaries();
  const lastJournalEdit = journalPosts.reduce((latest, post) => Math.max(latest, savedLastModified(post.updatedAt)?.getTime() || 0), 0);
  entries.push({ url: localeUrl("ko", "/journal"), lastModified: lastJournalEdit ? new Date(lastJournalEdit) : undefined, changeFrequency: "weekly", priority: 0.6 });
  for (const post of journalPosts) {
    entries.push({ url: localeUrl("ko", journalPostPath(post.id)), lastModified: savedLastModified(post.updatedAt), changeFrequency: "monthly", priority: 0.5 });
  }
  return entries;
}
