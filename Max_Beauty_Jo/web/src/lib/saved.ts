"use client";

import { useSyncExternalStore } from "react";

// What the shopper keeps on this device (no accounts): cart lines, wishlist and coupon, plus the order being
// edited, if any. Only product slugs and quantities: prices and totals are always recalculated by Strapi.

type Line = { slug: string; qty: number };

/**
 * Editing a placed order (allowed until it leaves with the courier): the cart holds that order's items, checkout
 * saves to the same order number, and the shopper's own cart waits in `stash` until the edit ends.
 * Strapi re-checks the order number + phone and the order status on every quote and on save.
 */
export interface EditSession {
  number: string;
  phone: string;
  name: string;
  governorate: string;
  area: string;
  address: string;
  startedAt: number;
  stash: Line[];
}

export interface Saved {
  cart: Line[];
  wish: string[];
  coupon: string;
  edit: EditSession | null;
}

const KEY = "nadra";
const EVENT = "nadra:saved";
const EMPTY: Saved = { cart: [], wish: [], coupon: "", edit: null };
// an edit left open is dropped after a day, so a later visit shops normally
const EDIT_TTL = 24 * 60 * 60_000;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const lines = (v: unknown): Line[] =>
  Array.isArray(v) ? v.filter((c): c is Line => !!c && typeof c.slug === "string" && Number.isInteger(c.qty) && c.qty > 0) : [];

function parseEdit(v: unknown): EditSession | null {
  if (!v || typeof v !== "object") return null;
  const e = v as Record<string, unknown>;
  const startedAt = Number(e.startedAt);
  if (!str(e.number, 30) || !str(e.phone, 20) || !Number.isFinite(startedAt) || Date.now() - startedAt > EDIT_TTL) return null;
  return {
    number: str(e.number, 30), phone: str(e.phone, 20), name: str(e.name, 80), governorate: str(e.governorate, 80),
    area: str(e.area, 120), address: str(e.address, 500), startedAt, stash: lines(e.stash),
  };
}

let lastRaw: string | null = null;
let lastValue: Saved = EMPTY;

function parse(raw: string | null): Saved {
  if (!raw) return EMPTY;
  try {
    const v = JSON.parse(raw) as Partial<Saved>;
    const edit = parseEdit(v.edit);
    return {
      // an expired edit gives the shopper their own cart back
      cart: v.edit && !edit ? lines((v.edit as Partial<EditSession>).stash) : lines(v.cart),
      wish: Array.isArray(v.wish) ? v.wish.filter((s): s is string => typeof s === "string") : [],
      coupon: typeof v.coupon === "string" ? v.coupon.slice(0, 30) : "",
      edit,
    };
  } catch {
    return EMPTY;
  }
}

function read(): Saved {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastValue = parse(raw);
  }
  return lastValue;
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, cb);
  };
}

export function writeSaved(next: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: keep working for this page view
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useSaved(): Saved {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Adds `qty` of a product to the cart on this device. Prices and stock are re-checked by Strapi at checkout. */
export function addToCart(slug: string, qty = 1) {
  const s = read();
  const n = Math.max(1, Math.min(99, Math.floor(qty)));
  const line = s.cart.find((c) => c.slug === slug);
  const cart = line ? s.cart.map((c) => (c.slug === slug ? { ...c, qty: Math.min(20, c.qty + n) } : c)) : [...s.cart, { slug, qty: Math.min(20, n) }];
  writeSaved({ ...s, cart });
}

/** Toggles a product in the wishlist; returns whether it is saved now. */
export function toggleWish(slug: string): boolean {
  const s = read();
  const has = s.wish.includes(slug);
  writeSaved({ ...s, wish: has ? s.wish.filter((x) => x !== slug) : [...s.wish, slug] });
  return !has;
}

/** Puts a product back in the wishlist at its old place (undo after removing it on /wishlist). */
export function restoreWish(slug: string, at: number) {
  const s = read();
  if (s.wish.includes(slug)) return;
  const wish = [...s.wish];
  wish.splice(Math.max(0, Math.min(at, wish.length)), 0, slug);
  writeSaved({ ...s, wish });
}

/** Sets a cart line's quantity (0 removes it). */
export function setQty(slug: string, qty: number) {
  const s = read();
  const n = Math.max(0, Math.min(20, Math.floor(qty)));
  writeSaved({ ...s, cart: n ? s.cart.map((c) => (c.slug === slug ? { ...c, qty: n } : c)) : s.cart.filter((c) => c.slug !== slug) });
}

export function removeLines(slugs: string[]) {
  const s = read();
  writeSaved({ ...s, cart: s.cart.filter((c) => !slugs.includes(c.slug)) });
}

export function setCoupon(code: string) {
  const s = read();
  writeSaved({ ...s, coupon: code.trim().toUpperCase().slice(0, 30) });
}

/** After an order: empty the cart and coupon (the wishlist stays). */
export function clearCart() {
  const s = read();
  writeSaved({ ...s, cart: [], coupon: "" });
}

/** Loads a placed order into the cart for editing; the shopper's current cart is kept aside. */
export function startEdit(order: Omit<EditSession, "startedAt" | "stash">, items: Line[]) {
  const s = read();
  const stash = s.edit ? s.edit.stash : s.cart;
  writeSaved({ ...s, cart: items.slice(0, 50), edit: { ...order, startedAt: Date.now(), stash } });
}

/** Ends editing (saved or given up): the shopper's own cart comes back. */
export function endEdit() {
  const s = read();
  if (!s.edit) return;
  writeSaved({ ...s, cart: s.edit.stash, edit: null });
}
