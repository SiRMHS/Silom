import "server-only";

import { cms, siteData, str } from "./cms";
import type { Faq } from "./faq";
import { toDock } from "./content";

/**
 * The magazine — the site's long-form writing, cms-core's blog. Reads mirror `content.ts`: published posts
 * only, newest first, every field already in the shape the pages render.
 */

export type PostCover = {
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
};

export type PostSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  accent: string;
  readMinutes: number;
  cover: PostCover | null;
  /** ISO string, or null for a post that has never been published. */
  publishedAt: string | null;
};

export type Post = PostSummary & { body: string; faqs: Faq[] };

export type PostComment = {
  id: string;
  author: string;
  body: string;
  /** ISO string. */
  createdAt: string;
};

type JsonText = string | Record<string, unknown> | null | undefined;
type CmsPost = {
  id: string;
  slug: string;
  title: JsonText;
  excerpt?: JsonText;
  contentHtml?: string;
  featuredImage?: string | null;
  featuredMedia?: { alt?: string | null; width?: number | null; height?: number | null } | null;
  publishedAt?: string | null;
  createdAt: string;
  faq?: unknown;
  postCategories?: { category: { title: JsonText } }[];
};

/** Persian text of a field that may be stored per language */
const fa = (v: JsonText): string =>
  typeof v === "string" ? v : v && typeof v === "object" ? str(v.fa ?? Object.values(v).find((x) => typeof x === "string")) : "";

const words = (html: string) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;

const toSummary = (p: CmsPost): PostSummary => {
  const tags = (p.postCategories ?? []).map((pc) => fa(pc.category.title)).filter(Boolean);
  return {
    id: p.id,
    slug: p.slug,
    title: fa(p.title),
    excerpt: fa(p.excerpt),
    category: tags[0] ?? "",
    tags,
    accent: "#ef4444",
    readMinutes: Math.max(1, Math.round(words(p.contentHtml ?? "") / 200)),
    cover: p.featuredImage
      ? {
          url: p.featuredImage,
          alt: str(p.featuredMedia?.alt),
          width: p.featuredMedia?.width ?? null,
          height: p.featuredMedia?.height ?? null,
        }
      : null,
    publishedAt: p.publishedAt ?? null,
  };
};

const toFaq = (v: unknown): Faq[] =>
  (Array.isArray(v) ? v : [])
    .map((f) => ({ q: str((f as { question?: unknown })?.question), a: str((f as { answer?: unknown })?.answer) }))
    .filter((f) => f.q && f.a);

/** Every published post, newest first, for the archive page. */
export async function getPosts(): Promise<PostSummary[]> {
  const res = await cms<{ posts: CmsPost[] }>("/api/blog/posts?limit=100");
  return (res?.posts ?? []).map(toSummary);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const res = await cms<{ post: CmsPost }>(`/api/blog/posts/slug/${encodeURIComponent(slug)}`);
  if (!res) return null;
  return { ...toSummary(res.post), body: res.post.contentHtml ?? "", faqs: toFaq(res.post.faq) };
}

/** Approved comments on a post, oldest first so a thread reads top to bottom. */
export async function getPostComments(slug: string): Promise<PostComment[]> {
  const res = await cms<{ comments: { id: string; name: string; body: string; createdAt: string }[] }>(
    `/api/blog/posts/slug/${encodeURIComponent(slug)}/comments`,
  );
  return (res?.comments ?? []).map((c) => ({ id: c.id, author: c.name, body: c.body, createdAt: c.createdAt }));
}

/** The posts either side of one, so an article can offer what to read next. */
export async function getAdjacentPosts(slug: string) {
  const all = await getPosts();
  const i = all.findIndex((p) => p.slug === slug);
  if (i === -1) return { previous: null, next: null };
  return { previous: all[i - 1] ?? null, next: all[i + 1] ?? null };
}

/** Everything the archive page renders. */
export async function getMagazineContent() {
  const [d, posts] = await Promise.all([siteData(), getPosts()]);
  return {
    strings: d.strings,
    posts,
    dock: d.list("dock").map(toDock),
  };
}

export type MagazineContent = Awaited<ReturnType<typeof getMagazineContent>>;
