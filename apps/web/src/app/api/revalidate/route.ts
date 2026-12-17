import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { CMS_TAG } from "@rahyad/core";

/**
 * cms-core calls this after every save (site.revalidateUrl in its sites/rahyad config), with the stack's
 * REVALIDATE_SECRET in x-revalidate-secret. Every CMS read shares one tag, so any save refreshes the site;
 * pages are rebuilt on their next visit while the old ones keep serving.
 */

const digest = (s: string) => createHash("sha256").update(s).digest();

export async function POST(request: Request) {
  const secret = process.env.CMS_REVALIDATE_SECRET ?? "";
  const given = request.headers.get("x-revalidate-secret") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(secret))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag(CMS_TAG, "max");
  return Response.json({ ok: true });
}
