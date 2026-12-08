"use client";

import Image from "next/image";
import { useState } from "react";
import type { BottleVM, ImageVM } from "@/lib/mappers";
import { Bottle } from "../Bottle";
import { useT } from "@/components/LocaleProvider";

/**
 * Product photos in a soft "studio" frame (the drawn bottle when there is no photo), with the sale / stock tags on
 * it, and thumbnails when there is more than one view. A texture photo uploaded in Strapi is one more view; there is
 * no drawn texture (owner's request 2026-12-06).
 */
export function Gallery({ images, bottle, textureImage, tags }: { images: ImageVM[]; bottle: BottleVM; textureImage: ImageVM | null; tags?: React.ReactNode }) {
  const t = useT();
  const photo = (img: ImageVM, main: boolean, first: boolean) => (
    <Image src={img.url} alt={main ? img.alt : ""} width={img.width} height={img.height} priority={main && first}
      sizes={main ? "(max-width: 900px) 100vw, 620px" : "72px"} />
  );
  const slides: { label: string; photo: boolean; render: (main: boolean) => React.ReactNode }[] = [
    ...(images.length
      ? images.map((img, i) => ({ label: `${t.a11y.productImage} ${i + 1}`, photo: true, render: (main: boolean) => photo(img, main, i === 0) }))
      : [{ label: t.a11y.productImage, photo: false, render: () => <Bottle bottle={bottle} /> }]),
    ...(textureImage ? [{ label: t.a11y.texture, photo: true, render: (main: boolean) => photo(textureImage, main, false) }] : []),
  ];
  const [i, setI] = useState(0);
  const cur = slides[Math.min(i, slides.length - 1)];
  return (
    // sticky beside the info column on desktop; on a photo, the studio backdrop with the photo blended into it (the
    // photo zooms a little on hover, only with a mouse and motion allowed)
    <div className="sticky top-[150px] max-tab-l:static">
      <div
        className={`relative aspect-square rounded-[28px] overflow-hidden border border-line isolate [&>img]:w-full [&>img]:h-full [&>img]:block [&>img]:object-contain [&>svg]:w-full [&>svg]:h-full [&>svg]:block [&>svg]:object-contain [@media(hover:hover)_and_(prefers-reduced-motion:no-preference)]:[&>img]:[transition:transform_0.6s_cubic-bezier(0.2,0.8,0.2,1)] [@media(hover:hover)_and_(prefers-reduced-motion:no-preference)]:[&:hover>img]:[transform:scale(1.06)] max-ph-l:rounded-[22px] ${cur.photo ? "bg-[radial-gradient(circle_at_50%_42%,#fff_0%,#fbf6f4_48%,#f1e7e4_100%)] [&>img]:p-[9%] [&>img]:mix-blend-multiply" : "bg-tile"}`}
      >
        {cur.render(true)}
        {tags}
      </div>
      {slides.length > 1 && (
        <div className="flex gap-2.5 mt-3 flex-wrap">
          {slides.map((sl, k) => (
            <button
              key={k}
              type="button"
              className={`w-[72px] h-[72px] rounded-[14px] border-2 border-line bg-tile p-0 overflow-hidden cursor-pointer [transition:border-color_0.2s] [&>*]:w-full [&>*]:h-full [&>*]:block [&>*]:object-contain hover:border-[color-mix(in_srgb,var(--acc)_45%,var(--line))] aria-pressed:border-acc ${sl.photo ? "[&>img]:p-[8%] [&>img]:mix-blend-multiply" : ""}`}
              aria-label={sl.label} aria-pressed={k === i} onClick={() => setI(k)}>
              {sl.render(false)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
