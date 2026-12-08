"use client";

import type { TrackedOrderVM } from "@/lib/mappers";
import { useT } from "@/components/LocaleProvider";

const STEPS = ["received", "preparing", "out_for_delivery", "delivered"] as const;

/** Order progress (demo .tl): a dot per step (::before) joined by a line to the next (::after); the steps reached are
 *  in the accent colour. A cancelled order shows its status instead. */
export function OrderTimeline({ status }: { status: TrackedOrderVM["status"] }) {
  const t = useT();
  if (status === "cancelled") return <p className="text-bad font-semibold">{t.track.status.cancelled}</p>;
  const at = STEPS.indexOf(status);
  return (
    <ol className="flex my-5 p-0 list-none">
      {STEPS.map((k, i) => (
        <li
          key={k}
          className={`flex-1 text-center relative text-[13px] pt-[30px] before:content-[''] before:absolute before:top-2 before:left-[50%] before:[transform:translateX(-50%)] before:size-4 before:rounded-[50%] before:z-1 after:content-[''] after:absolute after:top-[15px] after:inset-s-[50%] after:w-full after:h-0.5 last:after:hidden ${i <= at ? "text-ink font-semibold before:bg-acc" : "text-mut before:bg-line"} ${i < at ? "after:bg-acc" : "after:bg-line"}`}
          aria-current={i === at ? "step" : undefined}
        >
          {t.track.status[k]}
        </li>
      ))}
    </ol>
  );
}
