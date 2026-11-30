import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Seiten für Google: Startseite, Sparten und Rechner. Rechtliches ist noindex. */
export default function sitemap(): MetadataRoute.Sitemap {
  const seiten: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
    ["/", 1, "weekly"],
    ["/krankenkasse", 0.9, "weekly"],
    ["/versicherungen", 0.9, "monthly"],
    ["/vorsorge", 0.9, "monthly"],
    ["/hypothek", 0.9, "monthly"],
    ["/steuererklaerung", 0.9, "monthly"],
    ["/kmu", 0.9, "monthly"],
    ["/3a-rechner", 0.8, "monthly"],
    ["/finanzcheck", 0.8, "monthly"],
  ];
  const jetzt = new Date();
  return seiten.map(([pfad, priority, changeFrequency]) => ({
    url: pfad === "/" ? `${SITE_URL}/` : `${SITE_URL}${pfad}`,
    lastModified: jetzt,
    changeFrequency,
    priority,
  }));
}
