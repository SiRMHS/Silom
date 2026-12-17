import "server-only";

/**
 * The site's content lives in cms-core (sites/rahyad in SiRMHS/cms-core): its «متن صفحات» pages hold every
 * text and list the old built-in panel edited, the blog is the magazine.
 *
 * Reads are cached under one tag for an hour; the CMS calls /api/revalidate after each save, which drops the
 * tag. A failed read throws: at build that stops a deploy of blank pages, at runtime Next keeps serving the
 * last good page.
 */

export const CMS_URL = (process.env.NEXT_PUBLIC_CMS_API_URL || "https://api.rahyad.com").replace(/\/+$/, "");
export const CMS_TAG = "cms";

/** GET a CMS path; null on 404 */
export async function cms<T>(path: string): Promise<T | null> {
  const res = await fetch(`${CMS_URL}${path}`, {
    next: { revalidate: 3600, tags: [CMS_TAG] },
    signal: AbortSignal.timeout(10_000),
  } as RequestInit);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`CMS ${res.status} for ${path}`);
  return (await res.json()) as T;
}

/** The «متن صفحات» pages declared in sites/rahyad/cms.config.json */
const PAGES = ["site", "home", "services", "projects", "team", "contact", "magazine", "seo"] as const;

export type Item = Record<string, unknown>;

/** Every page's fields in one object (list keys are unique across pages), rich text as HTML */
async function allFields(): Promise<Item> {
  const pages = await Promise.all(
    PAGES.map(async (slug) => {
      const page = await cms<{ content: Item }>(`/api/pages/${slug}?html=1`);
      if (!page) throw new Error(`CMS page "${slug}" is missing`);
      return page.content;
    }),
  );
  return Object.assign({}, ...pages);
}

export type SiteData = {
  /** The old settings map: "contact.form.name" etc. (CMS field keys use _ for .) */
  strings: Record<string, string>;
  list: (key: string) => Item[];
};

export async function siteData(): Promise<SiteData> {
  const fields = await allFields();
  const strings: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) continue;
    strings[key.replaceAll("_", ".")] = typeof value === "boolean" ? (value ? "1" : "0") : String(value ?? "");
  }
  const list = (key: string) => {
    const items = fields[key];
    return Array.isArray(items) ? (items as Item[]).filter((x) => x.visible !== false) : [];
  };
  return { strings, list };
}

export const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
export const num = (v: unknown, fallback = 0) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
/** "one per line" fields */
export const lines = (v: unknown) => str(v).split("\n").map((s) => s.trim()).filter(Boolean);

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
const plain = (html: string) =>
  html.replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENTITIES[e] ?? "").trim();
const blankHtml = (html: string) => /^(\s|<p>\s*<\/p>)*$/.test(html);

/** «بخش‌های متن»: each heading 2 opens a { h, p } block (p stays HTML) */
export function htmlSections(html: unknown): { h: string; p: string }[] {
  return str(html)
    .split(/(?=<h2[\s>])/)
    .map((chunk) => {
      const m = chunk.match(/^<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*)$/);
      return m ? { h: plain(m[1]), p: m[2].trim() } : { h: "", p: chunk.trim() };
    })
    .map((b) => (blankHtml(b.p) ? { ...b, p: "" } : b))
    .filter((b) => b.h || b.p);
}

/** «سوالات متداول»: "question\nanswer" blocks separated by a blank line */
export function textFaqs(text: unknown): { q: string; a: string }[] {
  return str(text)
    .split(/\n\s*\n/)
    .map((block) => {
      const [q = "", ...a] = block.trim().split("\n");
      return { q: q.trim(), a: a.join("\n").trim() };
    })
    .filter((f) => f.q && f.a);
}

export const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
export const videoType = (url: string) => (/\.webm(\?|$)/i.test(url) ? "video/webm" : "video/mp4");

export const gallery = (v: unknown) => lines(v).map((url) => ({ url, alt: "", width: null, height: null }));
