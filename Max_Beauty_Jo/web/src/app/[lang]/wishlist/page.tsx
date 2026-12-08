import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { WishlistView } from "@/components/wishlist/WishlistView";
import { getT } from "@/lib/locale-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.wishlist.title, robots: { index: false } };
}

/** /wishlist: saved on this device only (no accounts). */
export default async function WishlistPage() {
  const t = await getT();
  return (
    <div className="wrap pb-16">
      <Breadcrumb items={[{ label: t.wishlist.title }]} />
      <WishlistView />
    </div>
  );
}
