import type { MetadataRoute } from "next";
import { categoriesWithProducts, categoryPath, departments, productPath, publishedProducts } from "@/data/catalog";
import { SITE_URL, sitemapLastModified } from "@/lib/seo";

export const dynamic = "force-static";

const routes = [
  "",
  "/portfolio",
  "/tattoos",
  "/piercings",
  "/services",
  "/aftercare",
  "/travel",
  "/artists",
  "/mountainside",
  "/contact",
  "/shop",
  "/shop/custom-print",
  ...departments.map((department) => `/shop/${department.slug}`),
  ...departments.flatMap((department) => categoriesWithProducts(department.slug).map((category) => categoryPath(category))),
  ...publishedProducts().map((product) => productPath(product)),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: sitemapLastModified(route),
    changeFrequency: "monthly" as const,
    priority: route === "" ? 1 : 0.8,
  }));
}
