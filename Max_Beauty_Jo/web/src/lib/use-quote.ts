"use client";

import { useEffect, useMemo, useState } from "react";
import type { ConflictVM, QuoteVM } from "./mappers";
import type { Saved } from "./saved";
import { useLocale } from "@/components/LocaleProvider";

export interface CartResponse {
  quote: QuoteVM | null;
  conflicts: ConflictVM[];
}

export interface QuoteState {
  data: CartResponse | null;
  loading: boolean;
  error: string | null;
  /** why Strapi refused the quote, e.g. "locked" when the order being edited left with the courier */
  reason: string | null;
}

/**
 * Asks the server (Strapi) for the cart totals whenever the cart, coupon or governorate change.
 * While an order is being edited, the quote is for that order (its stock and coupon), checked by number + phone.
 * The previous answer stays on screen while a new one loads; stale answers are discarded.
 */
export function useQuote(saved: Saved, governorate: string, enabled = true): QuoteState {
  const locale = useLocale();
  const body = useMemo(
    () =>
      JSON.stringify({
        items: saved.cart,
        coupon: saved.edit ? "" : saved.coupon,
        governorate,
        ...(saved.edit ? { edit: { number: saved.edit.number, phone: saved.edit.phone } } : {}),
      }),
    [saved.cart, saved.coupon, saved.edit, governorate],
  );
  const [state, setState] = useState<QuoteState & { key: string | null }>({ data: null, loading: false, error: null, reason: null, key: null });

  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setState((s) => ({ ...s, loading: true }));
      fetch(`/api/cart?locale=${locale}`, { method: "POST", headers: { "content-type": "application/json" }, body, signal: ctrl.signal })
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok) {
            setState((s) => ({ ...s, loading: false, error: j?.error?.message ?? String(r.status), reason: j?.error?.reason ?? null, key: body }));
            return;
          }
          setState({ data: j as CartResponse, loading: false, error: null, reason: null, key: body });
        })
        .catch((e: Error) => {
          if (e.name !== "AbortError") setState((s) => ({ ...s, loading: false, error: e.message, reason: null }));
        });
    }, 60);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [body, enabled, locale]);

  return { data: state.data, loading: state.loading || state.key !== body, error: state.error, reason: state.reason };
}
