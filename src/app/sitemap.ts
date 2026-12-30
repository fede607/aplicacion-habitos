import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://winterarc-2026.vercel.app";

// Solo las páginas públicas; la app privada no se indexa.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/opiniones", "/privacidad", "/terminos"].map((path) => ({
    url: `${BASE}${path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.5,
  }));
}
