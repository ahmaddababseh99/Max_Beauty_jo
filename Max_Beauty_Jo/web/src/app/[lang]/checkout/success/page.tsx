import type { Metadata } from "next";
import { getT } from "@/lib/locale-server";
import { Suspense } from "react";
import { SuccessView } from "@/components/checkout/SuccessView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.success.title, robots: { index: false } };
}

export default function SuccessPage() {
  return (
    <div className="wrap">
      <Suspense fallback={null}>
        <SuccessView />
      </Suspense>
    </div>
  );
}
