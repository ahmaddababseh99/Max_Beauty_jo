"use client";

import Link from "@/components/Link";
import type { CategoryNavItem } from "@/lib/catalog";
import { ChipFold } from "./ChipFold";

/**
 * Sub-category pills under a category title. They wrap on every screen; on phones (≤ 700px) they show two rows,
 * a bit smaller, with a "+N أقسام" chip that opens the rest (`ChipFold`; owner 2026-12-08: the sideways row hid
 * most of them). The current one always stays in view.
 */
export function CategoryNav({ label, items, allLabel }: { label: string; items: CategoryNavItem[]; allLabel: string }) {
  return (
    <nav className="col-span-full min-w-0" aria-label={label}>
      <ChipFold id="category-nav" current={items.findIndex((i) => i.current)} className="list-none m-0 p-0 flex flex-wrap gap-2">
        {items.map((i) => (
          <li key={i.slug} className="flex-none">
            <Link
              className={`inline-flex items-center gap-2 min-h-11 ps-4 pe-2 rounded-[999px] border no-underline text-[15px] whitespace-nowrap [transition:border-color_0.2s,color_0.2s,background_0.2s] max-tab:gap-1.5 max-tab:ps-3.5 max-tab:pe-1.5 max-tab:text-[14px] ${
                i.current
                  ? "bg-acc border-acc text-acc-ink font-semibold"
                  : "bg-card border-line text-ink font-medium can-hover:hover:border-[color-mix(in_srgb,var(--acc)_45%,var(--line))] can-hover:hover:text-acc"
              }`}
              href={`/categories/${i.slug}`}
              aria-current={i.current ? "page" : undefined}
            >
              {i.all ? allLabel : i.name}
              <span
                className={`min-w-7 p-[1px_8px] rounded-[999px] text-[12.5px] leading-[1.6] text-center [font-variant-numeric:tabular-nums] max-tab:min-w-6 max-tab:px-1.5 max-tab:text-[12px] ${
                  i.current ? "bg-[color-mix(in_srgb,var(--accInk)_20%,transparent)] text-acc-ink" : "bg-tile text-mut"
                }`}
              >
                {i.count}
              </span>
            </Link>
          </li>
        ))}
      </ChipFold>
    </nav>
  );
}
