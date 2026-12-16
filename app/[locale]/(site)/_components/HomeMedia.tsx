import type { AppLocale } from "@/i18n/routing";
import { HOME_MEDIA_COPY, HOME_MEDIA_VIDEO_IDS } from "@/lib/home-media";
import styles from "./HomeMedia.module.css";

/** Official players retain publisher thumbnails and graphics; no copied broadcast stills. */
export function HomeMedia({ locale }: { locale: AppLocale }) {
  const t = HOME_MEDIA_COPY[locale];
  const videos = HOME_MEDIA_VIDEO_IDS.map((id, index) => ({ id, ...t.stories[index] }));
  return (
    <section id="sunshine-on-air" aria-labelledby="home-media-title" className={styles.section}>
      <div className={styles.frame}>
        <header className={styles.header}>
          <h2 id="home-media-title">SUNSHINE ON AIR</h2>
          <span>MEDIA JOURNAL</span>
        </header>
        <div className={styles.rows}>
          {videos.map((video, index) => (
            <article key={video.id} className={styles.row} data-media-row data-layout={index === 0 ? "video-first" : "text-first"} aria-labelledby={`media-story-${video.id}`}>
              <div className={styles.copy} data-media-copy>
                <p className={styles.source}>{video.source}</p>
                <h3 id={`media-story-${video.id}`}>{video.heading}</h3>
                <p className={styles.description}>{video.description}</p>
                <p className={styles.detail}>{t.director}{locale !== "ko" && ` · ${t.korean}`}</p>
              </div>
              <div className={styles.player} data-media-player>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${video.id}`}
                  title={`${video.heading} · ${video.source} · ${t.korean}`}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
