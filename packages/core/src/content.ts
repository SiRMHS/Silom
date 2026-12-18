import "server-only";

import { pick } from "./strings";
import type { Faq } from "./faq";
import { gallery, isVideo, lines, num, siteData, str, textFaqs, htmlSections, videoType, type Item, type SiteData } from "./cms";

export { pick };

/**
 * Content the public site renders, read from cms-core (see ./cms). The shapes are the ones the pages were
 * written against when this read the site's own database, so the pages did not change.
 *
 * Every read falls back to a literal via `pick`, so an emptied field degrades to a plain page rather than a
 * blank one.
 */

export type Section = { h: string; p: string };

/**
 * One team member, in the shape every place that shows people renders.
 *
 * The home page's strip uses the name, role and portrait; the /contact roster
 * additionally shows `bio` and `focus`; the /team table shows `location`.
 * Reading the whole row for all three keeps a single mapper — a team member is
 * a handful of short columns, not a payload worth splitting in three.
 */
export type SiteTeamMember = {
  id: string;
  name: string;
  role: string;
  monogram: string;
  bio: string;
  location: string;
  focus: string[];
  accent: string;
  image: string | null;
  imageAlt: string;
  isVideo: boolean;
};

/** One slide of the testimonial slider: the quote and who said it. */
export type SiteTestimonial = {
  id: string;
  quote: string;
  name: string;
  role: string;
  image: string | null;
  imageAlt: string;
  /** First letter of the name — what a slide with no portrait shows instead. */
  initial: string;
};

/** A service, as a project links to it: enough to draw a chip. */
export type ProjectService = { slug: string; title: string; accent: string };

export type SiteProject = {
  id: string;
  slug: string;
  title: string;
  cat: string;
  year: string;
  tags: string[];
  color: string;
  client: string;
  role: string;
  summary: string;
  sections: Section[];
  faqs: Faq[];
  c: number;
  r: number;
  w: number;
  h: number;
  image: string | null;
  imageAlt: string;
  /** The clip the case study plays, when one has been uploaded in the panel. */
  film: ProjectFilm | null;
  gallery: { url: string; alt: string; width: number | null; height: number | null }[];
  /** Which services this project is an example of — empty on list views. */
  services: ProjectService[];
};

export type ProjectFilm = { url: string; type: string; poster: string | null };

const toTeamMember = (x: Item, i: number): SiteTeamMember => {
  const image = str(x.image) || null;
  return {
    id: `team-${i}`,
    name: str(x.name),
    role: str(x.role),
    monogram: str(x.monogram),
    bio: str(x.bio),
    location: str(x.location),
    focus: lines(x.focus),
    accent: str(x.accent),
    image,
    imageAlt: str(x.name),
    isVideo: image ? isVideo(image) : false,
  };
};

const words = (d: SiteData, key: string) => d.list(key).map((w) => ({ text: str(w.text), emphasis: str(w.emphasis) }));

const toStat = (x: Item, i: number) => ({ id: `stat-${i}`, value: num(x.value), suffix: str(x.suffix), label: str(x.label), accent: str(x.accent) });

const toPartner = (x: Item, i: number) => ({
  id: `partner-${i}`,
  name: str(x.name),
  src: str(x.image) || null,
  weight: num(x.weight, 700),
  spacing: str(x.spacing),
  italic: x.italic === true,
});

export const toDock = (x: Item, i: number) => ({
  id: `dock-${i}`,
  label: str(x.label),
  href: str(x.href),
  txLabel: str(x.txLabel) || null,
  txColor: str(x.txColor) || null,
});

/** `cat`/`c`/`r` rather than the field names: the canvas and case-study components were written against that shape. */
export function toSiteProject(p: Item, services: Item[]): SiteProject {
  const image = str(p.image) || null;
  const film = str(p.film);
  const bySlug = new Map(services.map((s) => [str(s.slug), s]));
  return {
    id: str(p.slug),
    slug: str(p.slug),
    title: str(p.title),
    cat: str(p.category),
    year: str(p.year),
    tags: lines(p.tags),
    color: str(p.color),
    client: str(p.client),
    role: str(p.role),
    summary: str(p.summary),
    sections: htmlSections(p.sections),
    faqs: textFaqs(p.faqs),
    c: num(p.col),
    r: num(p.row),
    w: num(p.w, 2),
    h: num(p.h, 1),
    image,
    imageAlt: str(p.title),
    // The hero doubles as the film's poster frame, so the clip never opens on a black rectangle while it buffers.
    film: film ? { url: film, type: videoType(film), poster: image } : null,
    gallery: gallery(p.gallery),
    // A hidden or unknown service has no page to open, so its chip is dropped rather than linked into a 404.
    services: lines(p.services).flatMap((slug) => {
      const s = bySlug.get(slug);
      return s ? [{ slug, title: str(s.title), accent: str(s.accent) }] : [];
    }),
  };
}

export const projectsOf = (d: SiteData) => d.list("projects").map((p) => toSiteProject(p, d.list("services")));

export async function getHomeContent() {
  const d = await siteData();
  const s = d.strings;
  const featuredCount = Math.max(0, Number(pick(s, "work.featuredCount", "3")) || 0);

  return {
    strings: s,
    manifestoWords: words(d, "manifestoWords"),
    footerWords: words(d, "footerWords"),
    stats: d.list("stats").map(toStat),

    // `slug` so an open accordion row can offer the full landing page.
    services: d.list("services").map((x) => ({
      id: str(x.slug),
      slug: str(x.slug),
      index: str(x.indexLabel),
      title: str(x.title),
      body: str(x.body),
      tags: lines(x.tags),
      accent: str(x.accent),
    })),

    // The featured strip is the head of the project list, so a card and the page it opens are the same item.
    work: projectsOf(d).slice(0, featuredCount),
    team: d.list("team").map(toTeamMember),
    partners: d.list("partners").map(toPartner),
    dock: d.list("dock").map(toDock),

    rail: d.list("rail").map((x, i) => ({
      id: `rail-${i}`,
      label: str(x.label),
      caption: str(x.caption),
      index: str(x.indexLabel),
      href: str(x.href),
      side: x.side === "END" ? ("end" as const) : ("start" as const),
      accent: str(x.accent),
    })),

    // The boot sequence always ends on the brand word, which is a text field so it can change on its own.
    bootWords: [...d.list("bootWords").map((w) => str(w.text)), pick(s, "boot.finalWord", "رهیاد")],
  };
}

export type HomeContent = Awaited<ReturnType<typeof getHomeContent>>;

export async function getProjectsContent() {
  const d = await siteData();
  return { strings: d.strings, projects: projectsOf(d), dock: d.list("dock").map(toDock) };
}

export type ProjectsContent = Awaited<ReturnType<typeof getProjectsContent>>;

/** The contact page: the form's copy and the studio's own details. */
export async function getContactContent() {
  const d = await siteData();
  return { strings: d.strings, dock: d.list("dock").map(toDock) };
}

export type ContactContent = Awaited<ReturnType<typeof getContactContent>>;

/**
 * The /team page: the studio described through the lists it already keeps — partners as clients, services
 * and their tags as capabilities, the stats, and the team.
 */
export async function getTeamContent() {
  const d = await siteData();
  return {
    strings: d.strings,
    team: d.list("team").map(toTeamMember),

    // A quote with nothing in it is a blank slide the reader has to click past, so it is dropped.
    testimonials: d
      .list("testimonials")
      .filter((x) => str(x.quote).trim())
      .map(
        (x, i): SiteTestimonial => ({
          id: `testimonial-${i}`,
          quote: str(x.quote),
          name: str(x.name),
          role: str(x.role),
          image: str(x.image) || null,
          imageAlt: str(x.name),
          initial: str(x.name).trim().charAt(0) || "«",
        }),
      ),

    partners: d.list("partners").map(toPartner),

    // A service with no tags has no list under its heading, so it is left out.
    capabilities: d
      .list("services")
      .filter((x) => lines(x.tags).length > 0)
      .map((x) => ({ id: str(x.slug), slug: str(x.slug), title: str(x.title), items: lines(x.tags), accent: str(x.accent) })),

    stats: d.list("stats").map(toStat),
    footerWords: words(d, "footerWords"),
    dock: d.list("dock").map(toDock),
  };
}

export type TeamContent = Awaited<ReturnType<typeof getTeamContent>>;

/** All visible projects in canvas order — for slug pages and static params. */
export async function getAllProjects(): Promise<SiteProject[]> {
  return projectsOf(await siteData());
}

export async function getProjectBySlug(slug: string): Promise<SiteProject | null> {
  return (await getAllProjects()).find((p) => p.slug === slug) ?? null;
}

/** Just the key/value strings — for metadata and small standalone reads. */
export async function getStrings(): Promise<Record<string, string>> {
  return (await siteData()).strings;
}

/** The words of the closing headline, for the footer every page ends on. */
export async function getFooterWords() {
  return words(await siteData(), "footerWords");
}

/** Dock links alone, for pages that only render the bottom navigation. */
export async function getDockLinks() {
  return (await siteData()).list("dock").map(toDock);
}
