import { createPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { BookingCta } from "@/components/booking-cta";
import { BookingButton } from "@/components/booking-button";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { services } from "@/data/site-content";

export const metadata = createPageMetadata(
  "/services",
  "Services | Illustrated Alex",
  "Custom tattooing, body piercing, cover-ups, sleeves, and traveling guest artist availability at Illustrated Alex.",
);

export default function ServicesPage() {
  return (
    <div className="bg-[#f3efe6] text-[#1a1511]">
    <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <BookingCta source="services_page" tone="light" />

      <SectionHeading
        eyebrow="Services"
        title="What we do"
        description="Every service is personal. No templates, no rush, no compromise on quality."
        level={1}
      />

      <div className="space-y-3">
        {services.map((service) => (
          <ServiceCard key={service.title} service={service} />
        ))}
      </div>

      <div className="border border-[#ddd4c4] bg-[#ece5d8] p-6">
        <p className="text-base font-medium text-[#1a1511]">
          Questions about a specific service?
        </p>
        <p className="mt-2 text-sm text-[#5c5047]">
          Every project is different. Appointments are recommended, and walk-ins may be available depending on timing.
          Text first so you can avoid waiting or arriving during a large tattoo session.
        </p>
        <p className="mt-3 text-sm text-[#5c5047]">
          <Link href="/tattoos" className="underline underline-offset-4">
            Tattoo shop
          </Link>
          {" · "}
          <Link href="/piercings" className="underline underline-offset-4">
            Piercings
          </Link>
        </p>
        <div className="mt-4">
          <BookingButton source="services_page_footer" />
        </div>
      </div>
    </div>
    </div>
  );
}
