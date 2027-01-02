import { createPageMetadata, studioJsonLd } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { BookingButton, bookingButtonLargeClass } from "@/components/booking-button";
import { TrackedLink } from "@/components/tracked-link";
import { clientReviews, PUBLIC_SITE_SLUG, REVIEWS_SOURCE_URL } from "@/data/reviews";
import {
  BOOKING_HOW_IT_WORKS,
  GIFT_CARD_URL,
  TEXT_STUDIO_URL,
  businessTagline,
  galleryItems,
  madFlasherStudioUrl,
  serviceAreaSentence,
  studioHoursSummary,
} from "@/data/site-content";

export const metadata = createPageMetadata(
  "/",
  "Tattoo & Piercing in Claremont, NH | Illustrated Alex",
  "Custom tattoos and professional body piercing at 18 Opera House Square in Claremont, NH. Explore the portfolio and text the studio to discuss your next appointment.",
);

const featuredPortfolio = galleryItems
  .filter(
    (item) =>
      item.status === "published" &&
      item.category !== "Piercings" &&
      item.category !== "Studio" &&
      item.category !== "In Progress",
  )
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .slice(0, 6);

const piercingPreview = galleryItems
  .filter((item) => item.status === "published" && item.category === "Piercings")
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .slice(0, 2);

const featuredReviews = clientReviews
  .filter((review) => review.siteSlug === PUBLIC_SITE_SLUG && review.status === "published" && review.featured)
  .sort((a, b) => a.sortOrder - b.sortOrder);

const heroShopUrl = "/shop";

export default function Home() {
  return (
    <div className="bg-[#0a0a0a]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(studioJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="relative overflow-hidden">
        <Image
          src="/images/studio/IMG_2491.webp"
          alt="Exterior of Illustrated Alex Tattoo and Piercing at 18 Opera House Square in Claremont, New Hampshire"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/80 to-black/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-[#0a0a0a]/30" />

        <div className="relative mx-auto grid w-full max-w-7xl gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:px-8 lg:py-12">
          <div>
            <div className="rounded-2xl border border-[#e0b15a]/70 bg-black/55 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.4)] sm:p-5">
              <BookingButton source="homepage_hero" className={bookingButtonLargeClass} />
              <p className="mt-3 max-w-xl text-[13px] leading-5 text-[#f0dfbf] sm:text-base sm:leading-6">{BOOKING_HOW_IT_WORKS}</p>
            </div>

            <p className="mt-6 text-[11px] font-semibold tracking-[0.2em] text-[#d6b27d]">{businessTagline.toUpperCase()}</p>
            <h1 className="font-display mt-3 text-4xl leading-[0.95] font-semibold tracking-[0.04em] text-[#f4e6c9] sm:text-6xl md:text-7xl lg:text-8xl">
              ILLUSTRATED
              <br />
              ALEX
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-[#e6d7ba] sm:text-lg sm:leading-8">
              Custom tattoos, professional piercing, and nearly four decades of experience. Based in Claremont, New
              Hampshire, with guest artist appearances in Connecticut and California.
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="rounded-full border border-[#9f7a3f]/60 bg-black/35 px-3 py-2 text-[10px] leading-tight text-[#ead6b3] sm:px-4 sm:py-1.5 sm:text-[11px]">
                18 Opera House Square, Claremont NH
              </span>
              <span className="rounded-full border border-[#9f7a3f]/60 bg-black/35 px-3 py-2 text-[10px] leading-tight text-[#ead6b3] sm:px-4 sm:py-1.5 sm:text-[11px]">
                Guest Artist: Enfield CT
              </span>
              <span className="rounded-full border border-[#9f7a3f]/60 bg-black/35 px-3 py-2 text-[10px] leading-tight text-[#ead6b3] sm:px-4 sm:py-1.5 sm:text-[11px]">
                Guest Artist: Redondo Beach CA
              </span>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-6 text-[#ead6b3]">
              <span className="font-semibold tracking-[0.12em] text-[#d6b27d]">HOURS </span>
              {studioHoursSummary}
            </p>

            <p className="mt-5 text-sm leading-6 text-[#c4aa7f]">
              Prefer to send a reference first?{" "}
              <TrackedLink
                href={TEXT_STUDIO_URL}
                eventName="text_studio_click"
                eventParams={{ source: "homepage_hero" }}
                className="underline underline-offset-4 hover:text-[#f0dfbf]"
              >
                Text the studio
              </TrackedLink>
              {" · "}
              <TrackedLink
                href={heroShopUrl}
                eventName="shop_click"
                eventParams={{ source: "homepage_hero" }}
                className="underline underline-offset-4 hover:text-[#f0dfbf]"
              >
                Shop jewelry and aftercare
              </TrackedLink>
            </p>
          </div>

          <div className="hidden w-full lg:block">
            <div className="relative mx-auto w-full max-w-[420px] rounded-3xl border border-[#8c6a37]/45 bg-black/35 p-5 backdrop-blur-md lg:ml-auto">
              <div className="absolute -inset-1 -z-10 rounded-3xl bg-gradient-to-br from-[#b48b4a]/18 to-transparent" />
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#8c6a37]/35 bg-gradient-to-b from-[#1a130b] to-black/80">
                <div className="absolute inset-5 z-0 rounded-[1.2rem] border border-[#a88245]/38 bg-[rgba(245,239,225,0.78)] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-12px_24px_rgba(86,60,26,0.14)] backdrop-blur-sm" />
                <Image
                  src="/images/brand/illustratedalex-logo-main.png"
                  alt="Illustrated Alex main logo"
                  fill
                  sizes="420px"
                  className="object-contain p-8"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/18 via-transparent to-transparent" />
              </div>
              <div className="mt-3 rounded-xl border border-[#8c6a37]/35 bg-black/45 px-3 py-2 text-center">
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#ecd9b7]">
                  Personal Studio Experience • Claremont NH
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-b border-[#7d5b2e]/40 bg-[#14110d] px-4 py-2 text-center">
        <a
          href={madFlasherStudioUrl}
          className="inline-flex min-h-11 items-center rounded px-2 text-sm font-semibold text-[#f0dfbf] underline decoration-[#bc8f4d] underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bc8f4d]"
        >
          Mad Flasher · Studio Flash &amp; Events
        </a>
      </div>

      <section className="border-t border-[#7d5b2e]/40 bg-[#0f0f0f] py-14 text-[#f0dfbf]">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-semibold tracking-[0.02em] sm:text-4xl">Featured Portfolio</h2>
          <p className="mt-2 text-sm text-[#d4c09c]">
            Custom tattoo work from recent sessions.{" "}
            <Link href="/tattoos" className="text-[#e1c18c] underline underline-offset-4">
              Tattoo shop in Claremont
            </Link>
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPortfolio.map((item) => (
              <article key={item.id} className="group overflow-hidden rounded-xl border border-[#7d5b2e]/30 bg-black/25">
                <div className="relative h-[220px] sm:h-[200px]">
                  <Image
                    src={item.imageUrl}
                    alt={item.altText}
                    fill
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </div>
                <div className="border-t border-[#7d5b2e]/30 px-3 py-2.5">
                  <p className="text-sm font-medium text-[#f2e1c2]">{item.title}</p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#c4aa7f]">{item.category}</p>
                </div>
              </article>
            ))}
          </div>
          <Link href="/portfolio" className="mt-6 inline-block text-sm text-[#e1c18c] underline underline-offset-4">
            View full portfolio
          </Link>
        </div>
      </section>

      <section className="border-t border-[#7d5b2e]/35 bg-[#121212] py-14 text-[#f0dfbf]">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-semibold tracking-[0.02em] sm:text-4xl">Client Reviews</h2>
          <p className="mt-2 text-sm text-[#d4c09c]">Read client feedback on Google.</p>

          <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredReviews.map((review) => (
              <article key={review.id} className="rounded-xl border border-[#7d5b2e]/40 bg-[#0f0f0f] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }, (_, index) => (
                      <span key={`${review.id}-star-${index}`} className={index < review.rating ? "text-[#d8b06d]" : "text-[#5a4a2d]"}>
                        ★
                      </span>
                    ))}
                  </div>
                  <span className="rounded-full border border-[#8e6a36]/50 bg-[#1a140d] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e2c48d]">
                    Google Review
                  </span>
                </div>
                <p className="mt-4 text-sm leading-7 text-[#e7d7b8]">&ldquo;{review.quote}&rdquo;</p>
                <p className="mt-4 text-sm font-semibold text-[#f0dfbf]">{review.reviewerName}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[#be9a62]">{review.serviceType}</p>
              </article>
            ))}
          </div>

          <Link
            href={REVIEWS_SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center rounded-full border border-[#bc8f4d] bg-transparent px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#e7d4b4]"
          >
            Read Reviews on Google ↗
          </Link>
        </div>
      </section>

      <section className="border-t border-[#7d5b2e]/35 bg-[#121212] py-14 text-[#f0dfbf]">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[0.02em] sm:text-4xl">Piercing Services</h2>
            <p className="mt-4 text-base leading-8 text-[#dbc8a7]">
              Professional piercing with anatomy-aware placement, quality jewelry, and clear aftercare guidance.
            </p>
            <Link href="/piercings" className="mt-5 inline-block text-sm text-[#e1c18c] underline underline-offset-4">
              Piercing information
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {piercingPreview.map((item) => (
              <div key={item.id} className="relative aspect-[4/5] overflow-hidden rounded-xl border border-[#7d5b2e]/40">
                <Image src={item.imageUrl} alt={item.altText} fill sizes="(max-width: 1024px) 100vw, 25vw" className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#7d5b2e]/35 bg-[#131313] py-10 text-[#f0dfbf]">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-semibold tracking-[0.02em] text-[#f0dfbf] sm:text-4xl">The studio</h2>
          <p className="mt-3 max-w-3xl text-base leading-8 text-[#dbc8a7]">
            Welcome to my new studio at 18 Opera House Square in Claremont, New Hampshire. Appointments are one-on-one
            for tattoo and piercing. {serviceAreaSentence}
          </p>
        </div>
      </section>

      <section className="border-t border-[#7d5b2e]/35 bg-[#131313] pb-16">
        <div className="mx-auto w-full max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="mb-8 rounded-xl border border-[#7d5b2e]/45 bg-[#0f0f0f] p-6 sm:p-8">
            <h2 className="font-display text-3xl font-semibold text-[#f0dfbf] sm:text-4xl">Meet the Artists</h2>
            <p className="mt-3 max-w-3xl text-base leading-8 text-[#dbc8a7]">
              Alex has been tattooing since 1986 and has spent decades building a career around custom work, piercing,
              consistency, and craftsmanship.
            </p>
            <Link
              href="/artists"
              className="mt-5 inline-block rounded-full border border-[#bc8f4d] bg-transparent px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#e7d4b4]"
            >
              MEET ALEX &amp; CHI
            </Link>
          </div>

          <div className="rounded-xl border border-[#c9a15a]/55 bg-[#0f0f0f] p-6 sm:p-8">
            <h2 className="font-display text-3xl font-semibold text-[#f0dfbf] sm:text-4xl">Book your appointment</h2>
            <p className="mt-3 max-w-2xl text-base leading-8 text-[#dbc8a7]">{BOOKING_HOW_IT_WORKS}</p>
            <div className="mt-6">
              <BookingButton source="homepage_book_section" />
            </div>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#c4aa7f]">
              Need jewelry, aftercare, or a gift card?{" "}
              <TrackedLink
                href="/shop"
                eventName="shop_click"
                eventParams={{ source: "homepage_book_section" }}
                className="underline underline-offset-4 hover:text-[#f0dfbf]"
              >
                Shop jewelry and aftercare
              </TrackedLink>
              {" · "}
              <TrackedLink
                href={GIFT_CARD_URL}
                eventName="gift_card_click"
                eventParams={{ source: "homepage_book_section" }}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-[#f0dfbf]"
              >
                Gift cards
              </TrackedLink>
              . Questions first?{" "}
              <TrackedLink
                href={TEXT_STUDIO_URL}
                eventName="text_studio_click"
                eventParams={{ source: "homepage_book_section" }}
                className="underline underline-offset-4 hover:text-[#f0dfbf]"
              >
                Text the studio
              </TrackedLink>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
