import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { TrackView } from "@/components/checkout/TrackView";
import { getT } from "@/lib/locale-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.track.title, robots: { index: false } };
}

export default async function TrackOrderPage() {
  const t = await getT();
  return (
    <div className="wrap">
      <Breadcrumb items={[{ label: t.success.track }]} />
      <Suspense fallback={null}>
        <TrackView />
      </Suspense>
    </div>
  );
}
