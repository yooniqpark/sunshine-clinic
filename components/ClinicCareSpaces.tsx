import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import type { AppLocale } from "@/i18n/routing";
import {
  getClinicSpaceGalleryItems,
  type ClinicCareSpacesContent,
  type ClinicSpaceGalleryContent,
} from "@/lib/clinic-care-spaces";

export function ClinicCareSpaces({
  content,
  gallery,
  locale,
}: {
  content: ClinicCareSpacesContent;
  gallery: ClinicSpaceGalleryContent;
  locale: AppLocale;
}) {
  const items = getClinicSpaceGalleryItems(gallery, content);

  return (
    <section
      id="tour"
      aria-labelledby="care-spaces-title"
      className={`scroll-mt-24 bg-cream py-24 lg:scroll-mt-32 lg:py-32${locale === "ko" ? " break-keep" : ""}`}
    >
      <div id="care-spaces" className="mx-auto max-w-7xl scroll-mt-24 px-5 lg:scroll-mt-32 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
            <div>
              <p className="text-[10px] font-bold tracking-[0.3em] text-brand-dark">
                {gallery.kicker}
              </p>
              <h2 id="care-spaces-title" className="mt-4 max-w-2xl text-balance font-serif text-4xl leading-tight lg:text-6xl">
                {gallery.titleLead}
                <br />
                <span className="text-brand-dark">{gallery.titleAccent}</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
              {gallery.description}
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:mt-16 lg:gap-x-8 lg:gap-y-10">
          {items.map((item) => (
            <Reveal key={item.id}>
              <figure>
                {/* Uniform 3:2 frames; portrait crops retain the room details,
                    while the existing landscape equipment photo stays uncropped. */}
                <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-ink/5">
                  <Image
                    src={item.image.src}
                    alt={item.imageAlt}
                    fill
                    sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) calc((100vw - 64px) / 2), (max-width: 1279px) calc((100vw - 96px) / 2), 592px"
                    loading="lazy"
                    quality={item.quality}
                    className="object-cover"
                    style={{ objectPosition: item.image.objectPosition }}
                  />
                </div>
                <figcaption className="mt-4">
                  <h3 className="font-serif text-xl leading-snug text-ink md:text-2xl">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                      {item.description}
                    </p>
                  )}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
