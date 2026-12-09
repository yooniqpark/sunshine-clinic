import Link from "next/link";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { listPublicBlogPostSummaries } from "@/lib/blog";
import { journalCoverPath, journalMetadata } from "@/lib/blog-seo";
import { clinicConfig } from "@/clinic.config";
import { SITE_URL } from "@yooniqpark/clinic-core/lib/seo";
import Director from "./Director";
import s from "./journal.module.css";

export const dynamic = "force-dynamic";
export const metadata = journalMetadata(SITE_URL, clinicConfig.brand);
const date = (value: string) => new Date(value).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

function PreviewImage({ src, featured = false }: { src: string | null; featured?: boolean }) {
  const className = featured ? s.featuredImage : s.thumbnail;
  if (!src) return <span className={`${className} ${s.imagePlaceholder}`} aria-hidden="true">S</span>;
  // Keep the image itself as the existing grid item. A picture/source wrapper
  // changes implicit grid placement in some browsers, even with display:contents.
  // eslint-disable-next-line @next/next/no-img-element -- The private endpoint supplies bounded, cached WebP derivatives.
  return <img src={`${src}&w=${featured ? 1200 : 240}&format=webp`} alt="" width={480} height={480} className={className}
    srcSet={[240, 480, 1200].map(width => `${src}&w=${width}&format=webp ${width}w`).join(", ")}
    sizes={featured ? "(max-width: 600px) calc(100vw - 86px), (max-width: 800px) 130px, 180px" : "(max-width: 600px) 72px, (max-width: 800px) 88px, 104px"}
    loading="lazy" decoding="async" />;
}

export default async function Journal({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "ko") notFound();
  setRequestLocale(locale);
  const posts = await listPublicBlogPostSummaries();
  const featured = posts[0];
  const remaining = featured ? posts.filter(post => post.id !== featured.id) : posts;
  return <section className={s.journal}><div className={s.layout}><div className={s.journalMain}>
    <span className={s.eyebrow}>SUNSHINE CLINIC BLOG</span><h1 className={s.title}>Doctor’s Blog</h1>
    <p className={s.subtitle}>진료실 밖에서도 이어지는, 진심 어린 대화.</p>
    {featured ? <>
      <Link prefetch={false} href={`/journal/${featured.id}`} className={s.featured}>
        <PreviewImage src={journalCoverPath(featured)} featured />
        <div className={s.featuredText}><span className={s.eyebrow}>{featured.category || "진료 이야기"}</span><h2>{featured.title}</h2><p className={s.meta}>{date(featured.createdAt)}</p><span className={s.read}>블로그 읽기 →</span></div>
      </Link>
      <div className={s.sectionLabel}><span>FROM THE NOTEBOOK</span><span>{posts.length}개의 이야기</span></div>
      {remaining.map((post, i) => <Link prefetch={false} key={post.id} className={s.row} href={`/journal/${post.id}`}><span className={s.number}>{String(posts.length - i - 1).padStart(2, "0")}</span><PreviewImage src={journalCoverPath(post)} /><div className={s.rowText}><h2>{post.title}</h2><p className={s.meta}>{post.category} · {date(post.createdAt)}</p></div><span aria-hidden="true">↗</span></Link>)}
    </> : <div className={s.empty}>선샤인의 이야기를 준비하고 있습니다.<br />새로운 글로 곧 찾아뵙겠습니다.</div>}
  </div><Director /></div></section>;
}
