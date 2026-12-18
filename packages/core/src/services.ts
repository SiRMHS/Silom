import "server-only";

import { projectsOf, toDock, type Section, type SiteProject } from "./content";
import { gallery, htmlSections, lines, siteData, str, textFaqs, videoType, type Item, type SiteData } from "./cms";
import type { Faq } from "./faq";

/**
 * Services, read from cms-core like the rest of the site (the «خدمات» page's list).
 *
 * One service is three things: a row in the home page's accordion, a card on the /services hub, and the
 * landing page that card opens. The projects shown on a landing page are the visible projects that list the
 * service's slug, in project order.
 */

/** Enough of a service to draw its card — the hub and the related rails. */
export type ServiceCard = {
  id: string;
  slug: string;
  index: string;
  title: string;
  body: string;
  tags: string[];
  accent: string;
  image: string | null;
  imageAlt: string;
  /** The clip the hub plays behind this service, when one has been uploaded. */
  film: ServiceFilm | null;
  /** Visible case studies filed under this service. */
  projectCount: number;
};

export type ServiceFilm = { url: string; type: string; poster: string | null };

export type SiteService = ServiceCard & {
  headline: string;
  excerpt: string;
  sections: Section[];
  faqs: Faq[];
  ctaTitle: string;
  ctaNote: string;
  gallery: { url: string; alt: string; width: number | null; height: number | null }[];
  projects: SiteProject[];
};

const toCard = (s: Item, projectCount: number): ServiceCard => {
  const image = str(s.image) || null;
  const film = str(s.film);
  return {
    id: str(s.slug),
    slug: str(s.slug),
    index: str(s.indexLabel),
    title: str(s.title),
    body: str(s.body),
    tags: lines(s.tags),
    accent: str(s.accent),
    image,
    imageAlt: str(s.title),
    // The hero still doubles as the film's poster frame, so a clip never opens on a black rectangle.
    film: film ? { url: film, type: videoType(film), poster: image } : null,
    projectCount,
  };
};

const projectsFor = (d: SiteData, slug: string) => projectsOf(d).filter((p) => p.services.some((s) => s.slug === slug));

/** Every visible service as a card, in panel order. */
export async function getServiceCards(): Promise<ServiceCard[]> {
  const d = await siteData();
  return d.list("services").map((s) => toCard(s, projectsFor(d, str(s.slug)).length));
}

/** The /services hub: its copy, the cards, and the bottom dock. */
export async function getServicesContent() {
  const d = await siteData();
  return {
    strings: d.strings,
    services: d.list("services").map((s) => toCard(s, projectsFor(d, str(s.slug)).length)),
    dock: d.list("dock").map(toDock),
  };
}

export type ServicesContent = Awaited<ReturnType<typeof getServicesContent>>;

/** Slugs of every visible service — for generateStaticParams and link lists. */
export async function getServiceSlugs(): Promise<string[]> {
  return (await siteData()).list("services").map((s) => str(s.slug));
}

/** One landing page, or null when the slug is unknown or the service is hidden. */
export async function getServiceBySlug(slug: string): Promise<SiteService | null> {
  const d = await siteData();
  const row = d.list("services").find((s) => s.slug === slug);
  if (!row) return null;
  const projects = projectsFor(d, slug);
  return {
    ...toCard(row, projects.length),
    headline: str(row.headline),
    excerpt: str(row.excerpt),
    sections: htmlSections(row.sections),
    faqs: textFaqs(row.faqs),
    ctaTitle: str(row.ctaTitle),
    ctaNote: str(row.ctaNote),
    gallery: gallery(row.gallery),
    projects,
  };
}
