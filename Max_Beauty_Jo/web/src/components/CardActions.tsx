"use client";

import { useEffect, useRef } from "react";
import { OPEN_CART_EVENT } from "@/lib/events";
import { addToCart, setQty, toggleWish, useSaved } from "@/lib/saved";
import { toast } from "@/lib/toast";
import { Icon } from "./Icon";
import { useT } from "@/components/LocaleProvider";
import type { Messages } from "@/messages";

/** The heart (ported from the demo's .wish): a 40px round button on a card's photo (cards place it with `[&>button]:`),
 *  or `inline`, a 48px outlined one beside the product page's buy button.
 *  `[display:grid]`, not `grid`: the class name `grid` is also the site's shared product-grid class (globals.css). */
export function WishButton({ slug, inline }: { slug: string; inline?: boolean }) {
  const t = useT();
  const on = useSaved().wish.includes(slug);
  return (
    <button
      type="button"
      className={`top-2.5 end-2.5 [display:grid] place-items-center rounded-[50%] bg-card [transition:color_0.2s,background_0.2s] ${
        inline ? "static size-12 flex-none border border-line" : "absolute size-10 [border:0] shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
      } ${on ? "text-acc" : "text-ink hover:text-acc"}`}
      aria-label={on ? t.a11y.removeFromWishlist : t.a11y.addToWishlist}
      aria-pressed={on}
      onClick={() => {
        const now = toggleWish(slug);
        toast(now ? { text: t.toast.saved, icon: "heart", action: { label: t.toast.view, href: "/wishlist" } } : { text: t.toast.unsaved });
      }}
    >
      <Icon name="heart" className={on ? "fill-current" : undefined} />
    </button>
  );
}

/** Adds to the cart and confirms with a toast (t: the page's messages, from useT()). */
export function addAndToast(t: Messages, slug: string, name: string, qty = 1) {
  addToCart(slug, qty);
  toast({ text: t.toast.added(name), icon: "check", action: { label: t.toast.viewCart, event: OPEN_CART_EVENT } });
}

// the round add button (demo .add); greyed out and inert when sold out
const ADD =
  "[display:grid] place-items-center flex-none size-11 rounded-[50%] [border:0] bg-acc text-acc-ink [transition:background_0.2s,filter_0.2s] " +
  "hover:[filter:brightness(1.1)] active:[transform:translateY(1px)] disabled:bg-line disabled:text-mut disabled:cursor-not-allowed disabled:[filter:none]";

export function AddButton({ slug, name, out }: { slug: string; name: string; out: boolean }) {
  const t = useT();
  if (out) {
    return (
      <button type="button" className={ADD} disabled aria-label={t.a11y.outOfStock}>
        <Icon name="x" />
      </button>
    );
  }
  return (
    <button type="button" className={ADD} aria-label={`${t.a11y.addToCart}: ${name}`} onClick={() => addAndToast(t, slug, name)}>
      <Icon name="plus" />
    </button>
  );
}

// the most of one product a card can put in the cart (as on the product page; checkout re-checks the real stock)
const MAX_QTY = 20;

/** How many of this product are in the cart on this device (0 when none). */
export function useCartQty(slug: string): number {
  return useSaved().cart.find((l) => l.slug === slug)?.qty ?? 0;
}

/**
 * Cards (offers, the product page example, the wishlist): once a product is in the cart, "أضف" becomes this
 * + qty − control (owner, 2026-12-08: "make it available to add more, not one product"). + adds one more (up to 20),
 * − takes one away; at 1 it takes the product out of the cart and the card shows "أضف" again.
 */
export function CartStepper({ slug, name, qty, className, onEmpty }: {
  slug: string;
  name: string;
  qty: number;
  className?: string;
  /** called just before the last one is taken out (the card moves focus back to its add button) */
  onEmpty?: () => void;
}) {
  const t = useT();
  const max = qty >= MAX_QTY;
  return (
    <div className={className} role="group" aria-label={`${t.a11y.quantity}: ${name}`}>
      <button
        type="button"
        aria-label={t.a11y.increase}
        aria-disabled={max || undefined}
        onClick={() => (max ? toast({ text: t.toast.maxQty }) : addToCart(slug, 1))}
      >
        <Icon name="plus" />
      </button>
      <output aria-live="polite">{qty}</output>
      <button
        type="button"
        aria-label={qty <= 1 ? t.cart.removeItem(name) : t.a11y.decrease}
        onClick={() => {
          if (qty <= 1) onEmpty?.();
          setQty(slug, qty - 1);
        }}
      >
        <Icon name="minus" />
      </button>
    </div>
  );
}

/**
 * Keeps keyboard focus in a card's buy area when "أضف" turns into the + qty − control and back (the button that had
 * focus is replaced). Call `keep()` in the click handler; after the swap, focus moves to the new first button.
 */
export function useKeepFocus<T extends HTMLElement>(swapped: boolean) {
  const box = useRef<T>(null);
  const pending = useRef(false);
  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    const el = box.current?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    // only when the focused button was the one replaced (focus fell back to the page), never taking it from elsewhere
    if (el && (!document.activeElement || document.activeElement === document.body)) el.focus();
  }, [swapped]);
  return { box, keep: () => { pending.current = true; } };
}
