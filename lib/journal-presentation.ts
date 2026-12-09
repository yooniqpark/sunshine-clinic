import sanitizeHtml from "sanitize-html";

const editorialHeading = /^게시\s*설정\s*[(（]\s*본문에\s*넣지\s*마세요\s*[)）]$/;
const legacyInquiry = "/care/treatments/laser-hair-removal";
const treatmentInquiry = "/community/contact#treatment-inquiry";
const plain = (value: string) => sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim();

function withoutEditorialAppendix(html: string) {
  for (const match of html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]\s*>/gi)) {
    if (editorialHeading.test(plain(match[1]))) return html.slice(0, match.index);
  }
  return html;
}

function isLegacyInquiry(href: string) {
  try {
    const url = new URL(href, "https://mysunshineclinic.com");
    return ["mysunshineclinic.com", "www.mysunshineclinic.com"].includes(url.hostname)
      && url.pathname.replace(/\/+$/, "") === legacyInquiry;
  } catch {
    return false;
  }
}

/**
 * Prepare the public view while retaining the imported source for editing.
 * Separate media URLs first so their original image-position keys stay valid.
 */
export function publicJournalHtml(html: string, title: string) {
  let imageNumber = 0;
  const imageContext = title.replace(/\s+/g, " ").trim().slice(0, 100) || "진료 안내";
  return sanitizeHtml(withoutEditorialAppendix(html), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "h1", "h2", "h3", "span", "sup", "sub", "u", "s"],
    allowedAttributes: {
      a: ["href", "name", "target", "rel", "title"],
      img: ["src", "alt", "width", "height", "loading", "decoding"],
      span: ["class"], p: ["class"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"],
    },
    allowedClasses: { span: [/^docx-color-[a-f0-9]{6}$/], p: ["docx-center"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["data", "http", "https"] },
    allowProtocolRelative: false,
    transformTags: {
      a(tagName, attribs) {
        if (isLegacyInquiry(attribs.href || "")) {
          return { tagName, attribs: { href: treatmentInquiry, title: "레이저 제모 상담 문의" } };
        }
        return { tagName, attribs };
      },
      img(tagName, attribs) {
        imageNumber++;
        return {
          tagName,
          attribs: {
            ...attribs,
            // Explicitly empty alt is intentional decoration.
            ...(!Object.hasOwn(attribs, "alt") ? { alt: imageContext + " 참고 이미지 " + imageNumber } : {}),
            loading: "lazy",
            decoding: "async",
          },
        };
      },
    },
    exclusiveFilter(frame) {
      const text = frame.text.replace(/\s+/g, " ").trim();
      return (frame.tag === "p" && /^게시\s*순서\s*[:：]/.test(text))
        || (frame.tag === "table" && text.includes("검색 요약(메타 설명)") && text.includes("본문 분량"));
    },
  });
}
