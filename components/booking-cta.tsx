import Link from "next/link";
import { BookingButton } from "@/components/booking-button";
import { BOOKING_HOW_IT_WORKS, TEXT_STUDIO_URL } from "@/data/site-content";

type BookingCtaProps = {
  source: string;
  heading?: string;
  tone?: "dark" | "light";
};

export function BookingCta({
  source,
  heading = "Book your appointment",
  tone = "dark",
}: BookingCtaProps) {
  const isLight = tone === "light";

  return (
    <section
      className={
        isLight
          ? "rounded-xl border border-[#cbb892] bg-[#fff8ea] p-6 sm:p-8"
          : "rounded-xl border border-[#c9a15a]/55 bg-[#14110d] p-6 sm:p-8"
      }
    >
      <h2
        className={`font-display text-3xl font-semibold sm:text-4xl ${
          isLight ? "text-[#1a1511]" : "text-[#f0dfbf]"
        }`}
      >
        {heading}
      </h2>
      <p className={`mt-3 max-w-2xl text-base leading-7 ${isLight ? "text-[#5c5047]" : "text-[#dbc8a7]"}`}>
        {BOOKING_HOW_IT_WORKS}
      </p>
      <div className="mt-6 flex flex-col items-start gap-3">
        <BookingButton source={source} />
        <p className={`text-sm leading-6 ${isLight ? "text-[#5c5047]" : "text-[#c4aa7f]"}`}>
          Questions first?{" "}
          <Link
            href={TEXT_STUDIO_URL}
            className={`underline underline-offset-4 ${
              isLight ? "text-[#1a1511] hover:text-black" : "text-[#e1c18c] hover:text-[#f0dfbf]"
            }`}
          >
            Text the studio
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
