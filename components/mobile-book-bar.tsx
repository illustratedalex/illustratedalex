"use client";

import { useEffect, useState } from "react";
import { BookingButton } from "@/components/booking-button";

export function MobileBookBar() {
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;

    const footer = document.getElementById("site-footer");
    if (!footer) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setFooterVisible(entry.isIntersecting);
      },
      { threshold: 0.08 },
    );

    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-[#c9a15a]/50 bg-[#0c0a08]/96 px-3 pt-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.45)] backdrop-blur md:hidden ${
        footerVisible ? "pointer-events-none translate-y-full opacity-0" : "translate-y-0 opacity-100"
      } transition-transform duration-200`}
      style={{ paddingBottom: "max(0.65rem, env(safe-area-inset-bottom))" }}
    >
      <BookingButton
        source="mobile_sticky_bar"
        label="Book Now"
        className="flex min-h-12 w-full items-center justify-center rounded-full border-2 border-[#f0d7a4] bg-[#e0b15a] px-5 py-3 text-center text-sm font-bold tracking-[0.1em] text-[#1a1105] uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4e6c9]"
      />
    </div>
  );
}
