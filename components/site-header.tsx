import Image from "next/image";
import Link from "next/link";
import { BookingButton } from "@/components/booking-button";
import { MobileNav } from "@/components/mobile-nav";
import { TrackedLink } from "@/components/tracked-link";
import { bookingUrl, primaryNav } from "@/data/site-content";

export function SiteHeader() {
  return (
    <header className="border-b border-[#6a5028]/40 bg-[#090909]">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 shrink items-center gap-2 sm:gap-3">
          <Image
            src="/images/brand/illustratedalex-logo-icon-512.png"
            alt="Illustrated Alex"
            width={48}
            height={48}
            className="h-9 w-9 rounded-full object-contain sm:h-10 sm:w-10"
          />
          <span className="truncate font-display text-[11px] font-semibold tracking-[0.12em] text-[#f2e4c7] sm:text-sm sm:tracking-[0.16em] md:text-base">
            ILLUSTRATED ALEX
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-4 text-xs tracking-[0.12em] text-[#f0e2c3]">
            {primaryNav.map((item) => (
              <li key={item.href}>
                {item.href === "/shop" ? (
                  <TrackedLink
                    href={item.href}
                    eventName="shop_click"
                    eventParams={{ source: "header_nav" }}
                    className="uppercase transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bc8f4d]"
                  >
                    {item.label.toUpperCase()}
                  </TrackedLink>
                ) : (
                  <Link
                    href={item.href}
                    className="uppercase transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bc8f4d]"
                  >
                    {item.label.toUpperCase()}
                  </Link>
                )}
              </li>
            ))}
            <li>
              <BookingButton
                source="header_desktop"
                label="Book Now"
                className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-[#f0d7a4] bg-[#e0b15a] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#1a1105] transition hover:bg-[#ecc57a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4e6c9]"
              />
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-2 xl:hidden">
          <BookingButton
            source="header_mobile"
            label="Book Now"
            className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-[#f0d7a4] bg-[#e0b15a] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#1a1105] transition hover:bg-[#ecc57a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4e6c9] sm:px-4 sm:text-xs"
          />
          <MobileNav items={[...primaryNav, { href: bookingUrl, label: "Book Now", external: true }]} />
        </div>
      </div>
    </header>
  );
}
