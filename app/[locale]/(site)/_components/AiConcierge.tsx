import { OpenClinicChatButton } from "@/components/OpenClinicChatButton";
import { getAiConciergeCopy } from "@/lib/ai-concierge";
import { AI_CONCIERGE_FONT_STYLESHEET } from "@/lib/ai-concierge-motion";
import { AiConciergeScene } from "./AiConciergeScene";
import styles from "./AiConcierge.module.css";

/** Third home section: sunlight on skin introduces the real clinic chat. */
export function AiConcierge({ locale }: { locale: string }) {
  const copy = getAiConciergeCopy(locale);
  if (!copy) return null;

  return (
    <section id="ai-concierge" data-ai-concierge data-locale={locale} aria-labelledby="ai-concierge-title" lang={locale === "zh" ? "zh-CN" : locale} className={styles.section}>
      <link rel="stylesheet" href={AI_CONCIERGE_FONT_STYLESHEET} precedence="concierge-fonts" />
      {locale === "zh" && <span id="chinese-ai-concierge" className={styles.legacyAnchor} aria-hidden="true" />}
      <AiConciergeScene />
      <div className={styles.frame}>
        <div className={styles.content} data-ai-copy>
          <h2 id="ai-concierge-title" className={styles.title}>
            <span className={styles.titleLine}><span data-ai-enter="first">{copy.title[0]}</span></span>
            <span className={styles.titleLine}><span data-ai-enter="second" className={styles.emphasis}>{copy.title[1]}</span></span>
          </h2>
          <div className={styles.bottom}>
            <p className={styles.description} data-ai-enter="description">{copy.description.join(" ")}</p>
            <div className={styles.actions} data-ai-chat-action data-ai-enter="action">
              <OpenClinicChatButton className={styles.action}>
                {copy.action}
              </OpenClinicChatButton>
            </div>
            <div className={styles.notes}>
              <p>{copy.disclaimer}</p>
              {locale === "zh" && copy.provider && (
                <div className={styles.provider}>
                  <p><span>{copy.provider.label}</span>{copy.provider.name}</p>
                  <p>{copy.provider.note}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
