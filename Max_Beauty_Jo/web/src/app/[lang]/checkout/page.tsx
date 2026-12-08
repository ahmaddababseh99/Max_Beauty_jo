import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { loadCatalog } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.checkout.title, robots: { index: false } };
}

/** /checkout: name, phone, governorate (names only; the fee shows in the summary), area, address, coupon; cash on delivery only. */
export default async function CheckoutPage() {
  const t = await getT();
  const locale = await getLocale();
  const catalog = await loadCatalog(locale);
  return (
    <div className="wrap">
      <Breadcrumb items={[{ label: t.checkout.title }]} />
      <header className="mb-[22px]">
        <h1 className="page-title mb-1.5">{t.checkout.title}</h1>
        <p className="m-0 text-mut text-[15.5px]">{t.checkout.lead}</p>
      </header>
      <CheckoutView governorates={catalog.governorates} priceNote={catalog.settings.priceNote} />
    </div>
  );
}
