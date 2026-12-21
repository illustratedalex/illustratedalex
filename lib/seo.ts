import type { Metadata } from "next";
import { clientReviews, PUBLIC_SITE_SLUG, REVIEWS_SOURCE_URL } from "../data/reviews.ts";
import {
  businessFullName,
  instagramProfiles,
  madFlasherStudioUrl,
  STUDIO_PHONE,
  studioGeo,
  studioHours,
} from "../data/site-content.ts";

export const SITE_URL = "https://www.illustratedalex.com";

export const defaultShareImage = {
  url: "/images/studio/new-studio-exterior.jpg",
  width: 2000,
  height: 1500,
  alt: "Exterior of Illustrated Alex studio at 18 Opera House Square",
};

export function createPageMetadata(path: string, title: string, description: string): Metadata {
  const url = new URL(path, SITE_URL).toString();

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: businessFullName,
      type: "website",
      images: [defaultShareImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultShareImage.url],
    },
  };
}

const serviceAreas = [
  { name: "Claremont", state: "New Hampshire" },
  { name: "Newport", state: "New Hampshire" },
  { name: "Lebanon", state: "New Hampshire" },
  { name: "Springfield", state: "Vermont" },
  { name: "Bellows Falls", state: "Vermont" },
];

export const studioJsonLd = {
  "@context": "https://schema.org",
  "@type": "TattooParlor",
  "@id": `${SITE_URL}/#studio`,
  name: businessFullName,
  url: `${SITE_URL}/`,
  telephone: STUDIO_PHONE,
  image: `${SITE_URL}/images/studio/new-studio-exterior.jpg`,
  address: {
    "@type": "PostalAddress",
    streetAddress: "18 Opera House Square",
    addressLocality: "Claremont",
    addressRegion: "NH",
    postalCode: "03743",
    addressCountry: "US",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: studioGeo.latitude,
    longitude: studioGeo.longitude,
  },
  openingHoursSpecification: studioHours.map((row) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: [...row.days],
    opens: row.opens,
    closes: row.closes,
  })),
  areaServed: serviceAreas.map((area) => ({
    "@type": "City",
    name: area.name,
    containedInPlace: { "@type": "State", name: area.state },
  })),
  sameAs: [...instagramProfiles.map((profile) => profile.href), madFlasherStudioUrl, REVIEWS_SOURCE_URL],
};

export const homepageReviews = clientReviews
  .filter((review) => review.siteSlug === PUBLIC_SITE_SLUG && review.status === "published" && review.featured)
  .sort((a, b) => a.sortOrder - b.sortOrder);

const homepageReviewCount = homepageReviews.length;
const homepageRatingValue =
  homepageReviewCount === 0
    ? 0
    : Number((homepageReviews.reduce((sum, review) => sum + review.rating, 0) / homepageReviewCount).toFixed(1));

export const homepageStudioJsonLd = {
  ...studioJsonLd,
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: homepageRatingValue,
    reviewCount: homepageReviewCount,
    bestRating: 5,
    worstRating: 1,
  },
  review: homepageReviews.map((review) => ({
    "@type": "Review",
    author: {
      "@type": "Person",
      name: review.reviewerName,
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
    reviewBody: review.quote,
    publisher: {
      "@type": "Organization",
      name: "Google",
    },
  })),
};

export function jsonLdHtml(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Content lastmod dates from git history, plus 2026-12-21 for pages updated in this SEO pass. */
const routeLastModified: Record<string, string> = {
  "": "2026-12-21",
  "/portfolio": "2026-11-17",
  "/tattoos": "2026-12-21",
  "/piercings": "2026-12-21",
  "/services": "2026-12-21",
  "/aftercare": "2026-11-05",
  "/travel": "2026-10-18",
  "/artists": "2026-11-17",
  "/mountainside": "2026-11-17",
  "/contact": "2026-12-21",
  "/shop": "2026-11-17",
  "/shop/custom-print": "2026-11-05",
};

export function sitemapLastModified(route: string) {
  if (routeLastModified[route]) return routeLastModified[route];
  if (route.startsWith("/shop/")) return "2026-11-17";
  return "2026-11-17";
}
