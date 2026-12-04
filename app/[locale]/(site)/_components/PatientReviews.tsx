import { KakaoIcon, NaverIcon } from "@/components/icons";
import { getPatientReviews, PATIENT_REVIEW_COPY, reviewLocale, type PatientReviewRecord, selectPatientReviews } from "@/lib/patient-reviews";
import { PatientReviewCarousel } from "./PatientReviewCarousel";
import styles from "./PatientReviews.module.css";

export function PatientReviews({ locale: localeInput, preview = false, records }: { locale: string; preview?: boolean; records?: readonly PatientReviewRecord[] }) {
  const locale = reviewLocale(localeInput);
  const copy = PATIENT_REVIEW_COPY[locale];
  const reviews = records ? selectPatientReviews(records, locale, { sourcePreview: preview }) : getPatientReviews(locale, preview);
  // No fabricated testimonials, placeholder authors or ratings on the public site.
  if (!reviews.length && !preview) return null;
  const placeholder = !reviews.length;
  const cards = placeholder ? Array.from({ length: 6 }, (_, index) => ({ id: `preview-${index}`, platform: index % 2 ? "kakao" as const : "naver" as const })) : reviews;

  return (
    <section id="reviews" className={styles.section} aria-labelledby="patient-reviews-title" data-patient-reviews data-review-design="clean-editorial" data-review-mode={placeholder ? "preview" : preview ? "source-preview" : "approved"}>
      <div className={styles.frame}>
        <p className={styles.eyebrow}>PATIENT REVIEWS</p>
        <h2 id="patient-reviews-title" className={styles.title}>{copy.title}</h2>
        <div className={styles.rule} aria-hidden="true" />
        <PatientReviewCarousel count={cards.length} controls={copy.controls}
          intro={<p className={styles.description}>{placeholder ? copy.previewLabel : preview ? copy.sourcePreviewLabel : copy.description}</p>}>
          {cards.map((card, index) => (
            <article key={card.id} className={styles.card} data-review-card data-review-platform={card.platform} data-nosnippet>
              <header className={styles.cardHeader}>
                <span className={styles.avatar} aria-hidden="true">
                  {placeholder ? <span className={styles.avatarLine} /> : reviews[index].authorLabel[0]}
                </span>
                {!placeholder && <span className={styles.author}>{reviews[index].authorLabel}</span>}
                <span className={styles.platform}>
                  {card.platform === "naver" ? <NaverIcon /> : <KakaoIcon />}
                  {copy.platform[card.platform]}
                </span>
              </header>
              {placeholder ? (
                <div className={styles.pending} data-review-placeholder>
                  <h3>{copy.previewTitle}</h3><p>{copy.previewText}</p>
                </div>
              ) : <blockquote className={styles.quote}><p>{reviews[index].text}</p></blockquote>}
              <footer className={styles.cardFooter}>
                {placeholder ? <span>{copy.previewLabel}</span> : <>
                  <time dateTime={reviews[index].date}>{reviews[index].date.replaceAll("-", ".")} · {copy.date[reviews[index].dateKind]}</time>
                  {reviews[index].excerpt && <span>{copy.excerptLabel}</span>}
                </>}
              </footer>
            </article>
          ))}
        </PatientReviewCarousel>
        {!placeholder && <p className={styles.note}>{copy.note}</p>}
      </div>
    </section>
  );
}
