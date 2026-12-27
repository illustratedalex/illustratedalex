import { createPageMetadata } from "@/lib/seo";
import { TryOnEditor } from "@/components/try-on-editor";
import { FloatingTextButton } from "@/components/floating-text-button";

export const metadata = createPageMetadata(
  "/try-on",
  "Tattoo Try-On Preview | Illustrated Alex",
  "Upload a photo and place a tattoo design on your own skin in the browser. Free try-on from Illustrated Alex Tattoo & Piercing in Claremont, NH. The real piece is custom-drawn by the artist.",
);

export default function TryOnPage() {
  return (
    <div className="bg-[#111] text-[#f0dfbf]">
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-8 space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#be9a62]">Try-on</p>
          <h1 className="font-display text-4xl font-semibold text-[#f0dfbf] sm:text-5xl">See a tattoo on you</h1>
          <p className="max-w-2xl text-base leading-7 text-[#dbc8a7] sm:text-lg sm:leading-8">
            Upload a photo of the body area and a tattoo design, then drag, resize, and rotate the art until it sits
            where you want it. Illustrated Alex is at 18 Opera House Square in Claremont, NH.
          </p>
          <p className="max-w-2xl text-sm leading-6 text-[#be9a62]">
            The try-on processes photos locally in your browser and does not upload them to Illustrated Alex. Downloading saves a copy to your device. Clear photos when finished.
          </p>
        </div>
        <TryOnEditor />
      </div>
      <FloatingTextButton trackSource="try_on" />
    </div>
  );
}
