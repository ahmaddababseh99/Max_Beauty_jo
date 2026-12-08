"use client";

import Form from "next/form";
import Image from "next/image";
import Link from "@/components/Link";
import { useEffect, useId, useRef, useState } from "react";
import type { BottleVM, ImageVM } from "@/lib/mappers";
import { Bottle } from "./Bottle";
import { Icon } from "./Icon";
import { useLocale, useLocalePath, useT } from "./LocaleProvider";

interface Suggestion {
  slug: string;
  name: string;
  brand: string | null;
  price: string;
  image: ImageVM | null;
  bottle: BottleVM;
}

// a suggestion row (demo .sugg a)
const SUGG_LINK =
  "flex items-center gap-2.5 w-full p-2 rounded-[10px] no-underline text-[15px] leading-[1.5] hover:bg-blush2 focus-visible:bg-blush2";

/** Header search: suggestions while typing (top 5 + "see all"), Enter goes to /shop?q=. */
export function SearchBox({ placeholder }: { placeholder: string | null }) {
  const t = useT();
  const locale = useLocale();
  const lp = useLocalePath();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ q: string; total: number; items: Suggestion[] } | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();
  const term = q.trim();

  useEffect(() => {
    if (!term) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}&locale=${locale}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setRes({ q: term, ...d }))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [term, locale]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const show = open && !!term && res?.q === term;
  const close = () => setOpen(false);

  return (
    // a wide field with a filled button at its end; on phones and tablets a full-width row under menu · logo · cart
    <div
      ref={box}
      className="relative flex flex-1 items-center max-w-[680px] mx-auto py-[3px] pe-[3px] ps-[18px] bg-blush2 border border-line rounded-[999px] [transition:border-color_0.15s,box-shadow_0.15s] focus-within:border-acc focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--acc)_18%,transparent)] max-tab-l:order-5 max-tab-l:basis-full max-tab-l:max-w-none"
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <Form action={lp("/shop")} role="search" className="flex flex-1 items-center gap-1.5" onSubmit={close}>
        <input
          name="q"
          type="search"
          value={q}
          placeholder={placeholder ?? undefined}
          aria-label={t.a11y.search}
          autoComplete="off"
          role="combobox"
          className="w-full min-w-0 py-2.5 px-0 [border:0] bg-transparent [outline:0] text-[16px]"
          aria-autocomplete="list"
          aria-expanded={show}
          aria-controls={listId}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
        <button
          type="submit"
          className="[display:grid] place-items-center flex-none size-11 p-0 [border:0] not-focus-visible:rounded-[50%] bg-acc text-acc-ink cursor-pointer [transition:filter_0.15s,transform_0.15s] hover:[filter:brightness(1.08)] active:[transform:scale(0.96)] [&_.ico]:size-5"
          aria-label={t.a11y.search}
        >
          <Icon name="search" />
        </button>
      </Form>
      {show && (
        <div
          id={listId}
          className="absolute top-[calc(100%+6px)] inset-x-0 z-50 p-1.5 bg-card border border-line rounded-[16px] shadow-[0_18px_40px_rgba(40,10,25,0.14)]"
        >
          {res.items.length ? (
            <>
              <ul className="list-none m-0 p-0">
                {res.items.map((p) => (
                  <li key={p.slug}>
                    <Link className={SUGG_LINK} href={`/products/${p.slug}`} onClick={close}>
                      <span className="block flex-none size-11 overflow-hidden rounded-[8px] bg-tile [&>*]:block [&>*]:size-full">
                        {p.image ? <Image src={p.image.url} alt="" width={44} height={44} className="object-contain" /> : <Bottle bottle={p.bottle} />}
                      </span>
                      <span>
                        <b>{p.name}</b>
                        <small className="block text-mut">{[p.brand, p.price].filter(Boolean).join(" · ")}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className={`${SUGG_LINK} font-semibold`} href={`/shop?q=${encodeURIComponent(term)}`} onClick={close}>
                <Icon name="search" />
                {t.search.seeAll(res.total)}
              </Link>
            </>
          ) : (
            <p className="note p-2 m-0">{t.search.noResults}</p>
          )}
        </div>
      )}
    </div>
  );
}
