"use client";

import { OPEN_CART_EVENT } from "@/lib/events";
import { addToCart, setCoupon } from "@/lib/saved";
import { toast } from "@/lib/toast";
import { useT } from "@/components/LocaleProvider";

/** Adds every in-stock product of a bundle to the cart and applies the bundle coupon (Store settings). */
export function BundleAddButton({ slugs, label, coupon }: { slugs: string[]; label: string; coupon: string | null }) {
  const t = useT();
  return (
    <button
      type="button"
      className="btn sm"
      disabled={!slugs.length}
      onClick={() => {
        slugs.forEach((s) => addToCart(s, 1));
        if (coupon) setCoupon(coupon);
        toast({ text: coupon ? t.toast.bundleAddedCoupon(coupon) : t.toast.bundleAdded, icon: "check", action: { label: t.toast.viewCart, event: OPEN_CART_EVENT } });
      }}
    >
      {label}
    </button>
  );
}
