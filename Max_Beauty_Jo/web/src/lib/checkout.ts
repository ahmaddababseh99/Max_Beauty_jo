import { z } from "zod";
import { serverEnv } from "./env";
import type { Locale } from "@/messages";
import type { RawPlacedOrder, RawQuote, RawStrapiError, RawTrackedOrder } from "./strapi-types";

// Server-only access to the Strapi checkout endpoints (never cached: every quote is recalculated by Strapi).
// Every call names the language: product and governorate names and Strapi's error messages come back in it.

export const PHONE_RE = /^07[789]\d{7}$/;
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/);

const orderNumber = z.string().trim().toUpperCase().regex(/^[A-Z]{1,6}-?\d{3,10}$/);
const phone = z.string().transform((v) => v.replace(/\s/g, "")).pipe(z.string().regex(PHONE_RE));

/** Body of POST /api/cart (quote). Everything here is untrusted browser input. */
export const cartSchema = z.object({
  items: z.array(z.object({ slug, qty: z.number().int().min(1).max(20) })).max(50),
  coupon: z.string().trim().max(30).regex(/^[A-Za-z0-9_-]*$/).optional().default(""),
  governorate: z.string().trim().max(80).optional().default(""),
  // set while a placed order is being edited: Strapi checks number + phone and that the order is still editable
  edit: z.object({ number: orderNumber, phone }).optional(),
});
export type CartInput = z.infer<typeof cartSchema>;

/** Body of POST /api/checkout (place order). */
export const orderSchema = cartSchema.omit({ edit: true }).extend({
  items: cartSchema.shape.items.min(1),
  governorate: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  phone,
  area: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(500),
});
export type OrderInput = z.infer<typeof orderSchema>;

/** Body of POST /api/orders/edit (save changes to a placed order). Name and phone don't change; the coupon is the order's own. */
export const editSchema = z.object({
  number: orderNumber,
  phone,
  items: cartSchema.shape.items.min(1),
  governorate: z.string().trim().min(1).max(80),
  area: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(500),
});
export type EditInput = z.infer<typeof editSchema>;

export const trackSchema = z.object({ number: orderNumber, phone });

/** A 400 from Strapi's checkout (message in the request's language + which field / product). */
export class CheckoutRejected extends Error {
  constructor(
    message: string,
    readonly field: string | null,
    readonly product: string | null,
    readonly reason: string | null,
  ) {
    super(message);
    this.name = "CheckoutRejected";
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T | null> {
  const res = await fetch(new URL(`/api${path}`, serverEnv().STRAPI_URL), {
    ...init,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      ...(serverEnv().STOREFRONT_API_SECRET ? { "x-storefront-key": serverEnv().STOREFRONT_API_SECRET } : {}),
      ...init?.headers,
    },
  });
  if (res.status === 404) return null;
  if (res.status === 403) throw new Error("Strapi refused the storefront key: STOREFRONT_API_SECRET must match in web/.env and cms/.env");
  const body = (await res.json().catch(() => null)) as { data?: T; error?: RawStrapiError } | null;
  if (res.status === 400 && body?.error) {
    // `reason` "not_found" / "locked" for an order that can't be edited
    const d = body.error.details ?? {};
    throw new CheckoutRejected(body.error.message, d.field ?? null, d.product ?? null, d.reason ?? null);
  }
  if (!res.ok || !body?.data) throw new Error(`Strapi ${path} responded ${res.status}`);
  return body.data;
}

const toStrapi = (i: Pick<CartInput, "items" | "governorate"> & Partial<Pick<CartInput, "coupon" | "edit">>, locale: Locale) => ({
  locale,
  items: i.items.map((x) => ({ product: x.slug, quantity: x.qty })),
  coupon_code: i.edit ? undefined : i.coupon || undefined,
  governorate: i.governorate || undefined,
  ...(i.edit ? { edit: i.edit } : {}),
});

export const quote = async (i: CartInput, locale: Locale) =>
  (await call<RawQuote>("/checkout/quote", { method: "POST", body: JSON.stringify(toStrapi(i, locale)) }))!;

export const placeOrder = async (i: OrderInput, locale: Locale) =>
  (await call<RawPlacedOrder>("/checkout", {
    method: "POST",
    body: JSON.stringify({ ...toStrapi(i, locale), customer_name: i.name, phone: i.phone, area: i.area, address: i.address }),
  }))!;

export const editOrder = async (i: EditInput, locale: Locale) =>
  (await call<RawPlacedOrder>(`/orders/${encodeURIComponent(i.number)}/edit`, {
    method: "POST",
    body: JSON.stringify({ ...toStrapi(i, locale), phone: i.phone, area: i.area, address: i.address }),
  }))!;

export const trackOrder = (number: string, phone: string, locale: Locale) =>
  call<RawTrackedOrder>(`/orders/track/${encodeURIComponent(number)}?phone=${encodeURIComponent(phone)}&locale=${locale}`);
