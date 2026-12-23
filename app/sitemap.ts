import type { MetadataRoute } from "next";
import { categoriesWithProducts, categoryPath, departments, productPath, publishedProducts } from "@/data/catalog";

export const dynamic = "force-static";

const baseUrl = "https://www.illustratedalex.com";
const routes = [
  "",
  "/portfolio",
  "/tattoos",
  "/try-on",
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
    url: `${baseUrl}${route}`,
    changeFrequency: "monthly" as const,
    priority: route === "" ? 1 : 0.8,
  }));
}
