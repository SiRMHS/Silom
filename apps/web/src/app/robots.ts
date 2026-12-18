import type { MetadataRoute } from "next";
import { seoStrings, indexable, originFrom } from "@/lib/seo";

/**
 * /robots.txt
 *
 * /api holds only the CMS refresh hook, which has nothing to index.
 *
 * The whole site can be closed off from the panel with `seo.robots.indexable`,
 * for the window between the domain going live and the site being ready to be
 * found.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const s = await seoStrings();
  const origin = originFrom(s);

  if (!indexable(s)) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/api/",
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
