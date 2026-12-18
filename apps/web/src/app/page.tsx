import type { Metadata } from "next";
import GalektoHome from "@/components/GalektoHome";
import PageSections from "@/components/PageSections";
import BootScreen from "@/components/BootScreen";
import BrandHeader from "@/components/BrandHeader";
import BottomNav from "@/components/BottomNav";
import { getHomeContent, pick } from "@rahyad/core";
import { organizationJsonLd, originFrom, pageMetadata, seoStrings, websiteJsonLd } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export async function generateMetadata(): Promise<Metadata> {
  const s = await seoStrings();
  return pageMetadata({
    path: "/",
    title: pick(s, "seo.home.title", "رهیاد | آژانس خلاقیت، طراحی هویت برند و سایت در تهران"),
    description: pick(s, "seo.home.description", "رهیاد استودیوی خلاقیت در تهران است: طراحی هویت برند، طراحی و ساخت سایت، تولید ویدیو و محتوا و استراتژی رشد برای برندهایی که می‌خواهند درست دیده شوند."),
  });
}

export default async function Home() {
  // Read once here and hand down, rather than querying from several
  // components: one round trip, and the page still renders statically until a
  // CMS save revalidates it.
  const content = await getHomeContent();

  // The home page is the site's entry in a search index, and its visible text
  // is a boot animation and a video — nothing a crawler can read the studio's
  // name, address or profiles out of. This states them outright.
  const origin = originFrom(content.strings);

  return (
    <>
      <JsonLd data={organizationJsonLd(content.strings, origin)} />
      <JsonLd data={websiteJsonLd(content.strings, origin)} />
      <GalektoHome rail={content.rail} />
      <PageSections content={content} />
      <BootScreen />
      <BrandHeader ctaLabel="" />
      <BottomNav items={content.dock} />
    </>
  );
}
