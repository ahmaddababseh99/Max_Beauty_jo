"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { normalize } from "@/lib/text";
import { emptyFilters, hrefWith, type FlagKey, type ListKey, type ShopFilters, type Sort } from "@/lib/shop-params";
import { Icon } from "../Icon";
import { useT, useLocaleRouter } from "@/components/LocaleProvider";

const OPEN_EVENT = "nadra:filters";

export interface FilterGroup {
  key: ListKey;
  title: string;
  options: { value: string; label: string; count: number }[];
}

/** Filter panel: every change updates the URL (shareable, back button works); the server renders the results. */
export function FilterPanel({ path, filters, groups, flags, priceMax }: {
  path: string;
  filters: ShopFilters;
  groups: FilterGroup[];
  flags: { key: FlagKey; label: string }[];
  /** null: no priced products, so the price filter is hidden */
  priceMax: number | null;
}) {
  const t = useT();
  const router = useLocaleRouter();
  const [pending, start] = useTransition();
  // the panel shows the new state immediately; the URL (and the server-rendered results) follow
  const [view, setView] = useOptimistic(filters);
  const [open, setOpen] = useState(false);
  // while the slider is being dragged, its value is local; otherwise it shows the URL's max
  const [draft, setDraft] = useState<number | null>(null);
  const price = draft ?? view.max ?? priceMax ?? 0;
  const closeRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  // state updates inside the transition commit together with the navigation (no flash of the old value)
  const go = (next: ShopFilters) =>
    start(() => {
      setView(next);
      router.push(hrefWith(path, { ...next, page: 1 }), { scroll: false });
      setDraft(null);
    });
  const toggle = (key: ListKey, value: string, on: boolean) =>
    go({ ...view, [key]: on ? [...view[key], value] : view[key].filter((v) => v !== value) });

  return (
    <>
      {/* a sticky column on desktop; on tablets and phones a drawer from the inline start (closed: slid out and hidden) */}
      <aside
        id="shop-filters"
        className={`sticky top-[130px] max-h-[calc(100vh-150px)] overflow-auto pe-1.5 max-tab-l:fixed max-tab-l:top-0 max-tab-l:bottom-0 max-tab-l:start-0 max-tab-l:w-[min(340px,88vw)] max-tab-l:max-h-none max-tab-l:bg-card max-tab-l:z-60 max-tab-l:p-4 max-tab-l:shadow-[0_0_40px_rgba(0,0,0,0.2)] ${
          open
            ? "max-tab-l:[transform:none] max-tab-l:visible max-tab-l:[transition:transform_0.25s]"
            : "max-tab-l:[transform:translateX(calc(-105%*var(--x-fwd)))] max-tab-l:invisible max-tab-l:[transition:transform_0.25s,visibility_0s_0.25s]"
        } ${pending ? "opacity-[0.6] [transition:opacity_0.2s]" : ""}`}
        aria-label={t.a11y.filters}
        aria-busy={pending}
      >
        <div className="hidden max-tab-l:flex max-tab-l:justify-between max-tab-l:items-center">
          <h2 className="max-tab-l:text-[18px]">{t.shop.filterTitle}</h2>
          <button ref={closeRef} type="button" className="btn ghost sm [border:0] p-0 w-11 h-11" aria-label={t.a11y.close} onClick={() => setOpen(false)}>
            <Icon name="x" />
          </button>
        </div>
        {flags.length > 0 && (
          <fieldset className={GROUP}>
            {flags.map((f) => (
              <label key={f.key} className={CHECK}>
                <input className={CHECK_BOX} type="checkbox" checked={view[f.key]} onChange={(e) => go({ ...view, [f.key]: e.target.checked })} />
                {f.label}
              </label>
            ))}
          </fieldset>
        )}
        {groups.map((g) => (
          <FilterGroupBox key={g.key} group={g} selected={view[g.key]} onToggle={(v, on) => toggle(g.key, v, on)} />
        ))}
        {priceMax !== null && <div className={GROUP}>
          <h3 id="price-label" className={GROUP_TITLE}>
            {t.shop.priceUpTo} <b>{price}</b> {t.money.currency}
          </h3>
          <input
            className="w-full accent-acc"
            type="range"
            min={1}
            max={priceMax}
            step={1}
            value={price}
            aria-labelledby="price-label"
            onChange={(e) => {
              const v = Number(e.target.value);
              setDraft(v);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => go({ ...view, max: v >= priceMax ? null : v }), 350);
            }}
          />
        </div>}
        <div className="[border:0] p-[12px_0] m-0 min-w-0">
          <button type="button" className="btn ghost sm w-full" onClick={() => start(() => {
            setView({ ...emptyFilters(), sort: view.sort, cat: view.cat });
            // a brand page keeps its section (cat); every other listing goes back to its plain address as before
            router.push(view.cat ? hrefWith(path, { ...emptyFilters(), cat: view.cat }) : path, { scroll: false });
          })}>
            {t.shop.clearAll}
          </button>
        </div>
      </aside>
      <div
        className={`hidden max-tab-l:block max-tab-l:fixed max-tab-l:inset-0 max-tab-l:bg-[rgba(20,6,14,0.45)] max-tab-l:z-55 max-tab-l:[transition:opacity_0.2s] ${
          open ? "max-tab-l:opacity-100 max-tab-l:pointer-events-auto" : "max-tab-l:opacity-0 max-tab-l:pointer-events-none"
        }`}
        aria-hidden="true"
        onClick={() => setOpen(false)}
      />
    </>
  );
}

/* a filter group: a line under it (the last one, the clear button, drops it inline) */
const GROUP = "[border-width:0_0_1px] [border-style:none_none_solid] [border-color:currentcolor_currentcolor_var(--line)] p-[12px_0] m-0 min-w-0";
const GROUP_TITLE = "m-[0_0_6px] text-[15px] font-semibold p-0 font-body";
const CHECK = "flex items-center gap-2.5 p-[5px_0] cursor-pointer text-[15px] min-h-9";
const CHECK_BOX = "size-[18px] accent-acc flex-none";

const LONG_GROUP = 12;

/** One filter group. Long groups (e.g. 200+ brands) get a search box and scroll; ticked options stay visible. */
function FilterGroupBox({ group, selected, onToggle }: { group: FilterGroup; selected: string[]; onToggle: (value: string, on: boolean) => void }) {
  const t = useT();
  const [q, setQ] = useState("");
  const long = group.options.length > LONG_GROUP;
  const term = normalize(q);
  const shown = term ? group.options.filter((o) => selected.includes(o.value) || normalize(o.label).includes(term)) : group.options;
  return (
    <fieldset className={GROUP}>
      <legend className={GROUP_TITLE}>{group.title}</legend>
      {long && (
        <input
          className="w-full max-w-[420px] min-h-10 border border-line rounded-[999px] bg-card p-[0_14px] text-[15px] m-[2px_0_6px] focus:border-acc focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--acc)_18%,transparent)] focus:[outline:0]"
          type="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={group.key === "brand" ? t.brands.search : `${group.title}…`} aria-label={group.key === "brand" ? t.brands.search : group.title} />
      )}
      <div className={long ? "max-h-[300px] overflow-auto pe-1" : undefined}>
        {shown.map((o) => (
          <label key={o.value} className={CHECK}>
            <input className={CHECK_BOX} type="checkbox" checked={selected.includes(o.value)} onChange={(e) => onToggle(o.value, e.target.checked)} />
            <span dir="auto">{o.label}</span>
            <span className="ms-auto text-mut text-[13px]">{o.count}</span>
          </label>
        ))}
        {long && shown.length === 0 && <p className="note my-1.5 mx-0">{t.brands.noMatch}</p>}
      </div>
    </fieldset>
  );
}

/** Opens the filter drawer (tablets and phones): sliders icon, "فلترة" and, with filters on, their number in a badge
 *  (also in the button's accessible name). */
export function FilterToggle({ count = 0 }: { count?: number }) {
  const t = useT();
  return (
    <button
      type="button"
      className="hidden! max-tab-l:inline-flex! items-center justify-start gap-2.5 min-h-12 p-[0_16px] rounded-[14px] border border-line bg-card text-ink text-[15px] font-semibold cursor-pointer touch-manipulation [transition:border-color_0.15s,background_0.15s] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_45%,var(--line))] active:bg-[color-mix(in_srgb,var(--acc)_6%,var(--card))] focus-visible:outline-offset-2 max-tab-l:flex-[0_0_calc(40%-5px)] max-tab-l:min-w-0 max-tab-l:only:flex-[1_1_auto] max-ph:gap-1.5 max-ph:p-[0_12px] max-ph:text-[14.5px] motion-reduce:transition-none"
      aria-controls="shop-filters"
      aria-label={count > 0 ? t.shop.filterWithCount(count) : undefined}
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
    >
      <Icon name="sliders" className="size-[19px] flex-none text-acc" />
      {t.shop.filterButton}
      {count > 0 && (
        <span
          className="inline-grid place-items-center min-w-[22px] h-[22px] p-[0_6px] ms-auto rounded-[999px] bg-acc text-acc-ink text-[12.5px] font-bold leading-[1] [font-variant-numeric:tabular-nums]"
          aria-hidden="true"
        >
          {count}
        </span>
      )}
    </button>
  );
}

const BASIC_SORTS: Sort[] = ["popular", "price_asc", "price_desc"];

/** The sort menu; `sorts` adds route-specific orders (e.g. "discount" on /offers), `labels` renames some of them. */
export function SortSelect({ path, filters, sorts = BASIC_SORTS, labels }: { path: string; filters: ShopFilters; sorts?: Sort[]; labels?: Partial<Record<Sort, string>> }) {
  const t = useT();
  const router = useLocaleRouter();
  const [, start] = useTransition();
  const [sort, setSort] = useOptimistic(filters.sort);
  return (
    // the sort box's menu (ShopView puts the sort icon and the chevron around it)
    <select
      className="appearance-none w-full min-h-12 m-0 py-0 ps-11 pe-10 border border-line rounded-[14px] bg-card text-ink text-[15px] font-semibold cursor-pointer touch-manipulation transition-[border-color] duration-150 can-hover:hover:border-[color-mix(in_srgb,var(--acc)_45%,var(--line))] active:bg-[color-mix(in_srgb,var(--acc)_6%,var(--card))] focus-visible:outline-offset-2 max-ph:ps-10 max-ph:pe-[34px] max-ph:text-[14.5px] motion-reduce:transition-none"
      aria-label={t.a11y.sort}
      value={sort}
      onChange={(e) => {
        const next = e.target.value as Sort;
        start(() => {
          setSort(next);
          router.push(hrefWith(path, { ...filters, sort: next, page: 1 }), { scroll: false });
        });
      }}
    >
      {sorts.map((k) => (
        <option key={k} value={k}>
          {labels?.[k] ?? t.shop.sort[k]}
        </option>
      ))}
    </select>
  );
}
