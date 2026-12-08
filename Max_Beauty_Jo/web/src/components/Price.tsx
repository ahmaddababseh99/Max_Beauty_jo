"use client";

import { money } from "@/lib/format";
import { useLocale } from "@/components/LocaleProvider";

/** Final price, with the original price struck through when the product has its own discount.
 *  `lg` (product page): bigger, and keeps its size and the struck price beside it on phones. */
export function Price({ price, finalPrice, discountPercent, size = "md" }: { price: number; finalPrice: number; discountPercent: number; size?: "md" | "lg" }) {
  const locale = useLocale();
  const lg = size === "lg";
  return (
    <span className={lg ? "font-bold text-[28px] whitespace-nowrap tabular-nums" : "font-bold text-[17px] whitespace-nowrap tabular-nums max-ph:text-[15px]"}>
      {money(finalPrice, locale)}
      {discountPercent > 0 && (
        // md on phones: the old price goes under the new one
        <s className={lg ? "font-normal text-mut text-[13px] ms-1.5" : "font-normal text-mut text-[13px] ms-1.5 max-ph:block max-ph:m-0 max-ph:leading-[1.2]"}>
          {money(price, locale)}
        </s>
      )}
    </span>
  );
}
