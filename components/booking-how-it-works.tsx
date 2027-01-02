import { BOOKING_HOW_IT_WORKS, BOOKING_PHONE_NOTE } from "@/data/site-content";

type BookingHowItWorksProps = {
  tone?: "dark" | "light" | "hero";
  className?: string;
};

export function BookingHowItWorks({ tone = "dark", className = "" }: BookingHowItWorksProps) {
  const mainClass =
    tone === "hero"
      ? "max-w-xl text-[13px] leading-5 text-[#f0dfbf] sm:text-base sm:leading-6"
      : tone === "light"
        ? "max-w-2xl text-base leading-7 text-[#3f342c]"
        : "max-w-2xl text-base leading-7 text-[#dbc8a7]";

  const noteClass =
    tone === "light"
      ? "mt-1.5 max-w-2xl text-xs leading-5 text-[#5c5047]"
      : "mt-1.5 max-w-2xl text-xs leading-5 text-[#d2c09a]";

  return (
    <div className={className}>
      <p className={mainClass}>{BOOKING_HOW_IT_WORKS}</p>
      <p className={noteClass}>{BOOKING_PHONE_NOTE}</p>
    </div>
  );
}
