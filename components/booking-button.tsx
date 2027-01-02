import { TrackedLink } from "@/components/tracked-link";
import { BOOKING_URL } from "@/data/site-content";

export const bookingButtonClass =
  "inline-flex min-h-12 items-center justify-center rounded-full border-2 border-[#f0d7a4] bg-[#e0b15a] px-6 py-3 text-center text-sm font-bold tracking-[0.08em] text-[#1a1105] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:bg-[#ecc57a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4e6c9]";

export const bookingButtonLargeClass =
  "inline-flex min-h-14 w-full items-center justify-center rounded-full border-2 border-[#f6e2b4] bg-[#e8b85c] px-8 py-4 text-center text-base font-bold tracking-[0.1em] text-[#1a1105] uppercase shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition hover:bg-[#f0c56e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4e6c9] sm:w-auto sm:min-w-[18rem] sm:text-lg";

type BookingButtonProps = {
  source: string;
  label?: string;
  className?: string;
  href?: string;
};

export function BookingButton({
  source,
  label = "Book Your Appointment",
  className = bookingButtonClass,
  href = BOOKING_URL,
}: BookingButtonProps) {
  return (
    <TrackedLink
      href={href}
      eventName="book_now_click"
      eventParams={{ source }}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} on Square`}
      className={className}
    >
      {label}
    </TrackedLink>
  );
}
