"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "../Icon";

/**
 * The product's description in the info column (2026-12-08, owner: "معلومات المنتج should come before the facts"):
 * clamped to a few lines with a soft fade, and "اقرأ المزيد" / "اقرأ أقل" only when the text is longer than that.
 * The hidden part stays in the page (screen readers and search engines read all of it).
 */
export function ReadMore({ children }: { children: ReactNode }) {
  const t = useT();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = box.current;
    // measured while clamped only (open, the box is as tall as its text)
    if (!el || open) return;
    const ro = new ResizeObserver(() => setLong(el.scrollHeight > el.clientHeight + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  return (
    <>
      {/* closed: about seven lines, the last ones fading out (a mask, so it works on any background) */}
      <div
        id={id}
        ref={box}
        className={`text-[15.5px] leading-[1.85] wrap-anywhere pb-2.5 [&_:is(p,ul,ol,blockquote)]:m-[0_0_10px] [&_:is(ul,ol)]:ps-[22px] [&_li]:mb-0.5 [&_li::marker]:text-acc [&_:is(h3,h4,h5,h6)]:m-[14px_0_6px] [&_:is(h3,h4,h5,h6)]:text-[16px] [&>:last-child]:mb-0 [&_a]:text-acc ${open ? "" : "max-h-[calc(1.85em_*_7)] overflow-hidden"} ${long && !open ? "[mask-image:linear-gradient(to_bottom,#000_58%,transparent)]" : ""}`}
      >
        {children}
      </div>
      {long && (
        <button
          type="button"
          className="group/rm inline-flex items-center gap-1.5 min-h-11 -mt-0.5 px-0.5 py-0 [border:0] [background:none] text-acc text-[14.5px] font-semibold cursor-pointer hover:underline hover:underline-offset-3"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? t.product.readLess : t.product.readMore}
          <Icon name="chev" className="size-4 [transition:transform_0.2s] group-aria-expanded/rm:[transform:rotate(180deg)] motion-reduce:[transition:none]" />
        </button>
      )}
    </>
  );
}
