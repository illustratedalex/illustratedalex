import Link from "next/link";
import { BookingButton } from "@/components/booking-button";
import { TrackedLink } from "@/components/tracked-link";
import {
  BOOKING_HOW_IT_WORKS,
  businessFullName,
  GIFT_CARD_URL,
  primaryNav,
  studioAddress,
  studioHoursCompact,
} from "@/data/site-content";

export function SiteFooter() {
  return (
    <footer id="site-footer" className="mt-16 border-t border-[#7d5b2e]/35 bg-[#0d0d0d] text-[#f0dfbf]">
      <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-10 sm:px-6 md:pb-12 lg:px-8">
        <section className="mb-8 rounded-xl border border-[#c9a15a]/50 bg-[#14110d] p-5 sm:p-6">
          <h2 className="font-display text-2xl font-semibold text-[#f0dfbf] sm:text-3xl">Book your appointment</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[#dbc8a7]">{BOOKING_HOW_IT_WORKS}</p>
          <div className="mt-5">
            <BookingButton source="footer" />
          </div>
        </section>
        <p className="text-sm font-medium">{businessFullName}</p>
        <p className="mt-1 text-sm text-[#dbc8a7]">{studioAddress}</p>
        <p className="mt-1 text-sm text-[#dbc8a7]">{studioHoursCompact}</p>
        <nav aria-label="Footer navigation" className="mt-3">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#d7c4a1]">
            {primaryNav.map((item) => (
              <li key={item.href}>
                {item.href === "/shop" ? (
                  <TrackedLink
                    href={item.href}
                    eventName="shop_click"
                    eventParams={{ source: "footer_nav" }}
                    className="inline-block py-1 hover:underline"
                  >
                    {item.label}
                  </TrackedLink>
                ) : (
                  <Link href={item.href} className="inline-block py-1 hover:underline">
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
            <li>
              <Link href="/mountainside" className="inline-block py-1 hover:underline">
                Mountainside Legacy
              </Link>
            </li>
            <li>
              <TrackedLink
                href={GIFT_CARD_URL}
                eventName="gift_card_click"
                eventParams={{ source: "footer_nav" }}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block py-1 hover:underline"
              >
                Gift Cards ↗
              </TrackedLink>
            </li>
          </ul>
        </nav>
        <p className="mt-4 text-sm text-[#d7c4a1]">
          Also built by Alex:{" "}
          <Link
            href="https://needlebooking.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block py-1 underline underline-offset-4 hover:text-[#f0dfbf]"
          >
            NeedleBook — tattoo booking and studio software ↗
          </Link>
        </p>
        <p className="mt-2 text-sm text-[#d7c4a1]">
          Planning a tattoo request?{" "}
          <a
            href="https://needlebooking.com/guides/tattoo-booking-request"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-[#f0dfbf]"
          >
            NeedleBooking booking-request checklist ↗
          </a>
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#7d5b2e]/35 pt-4">
          <p className="text-xs text-[#be9a62]">
            © {new Date().getFullYear()} {businessFullName}
          </p>
          <Link
            href="https://deadsignal.co"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-[#9d8865] hover:text-[#c9b18a]"
          >
            Built &amp; Managed by DeadSignal
          </Link>
        </div>
      </div>
    </footer>
  );
}
