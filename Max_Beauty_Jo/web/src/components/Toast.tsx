"use client";

import Link from "@/components/Link";
import { dismissToast, useToast } from "@/lib/toast";
import { Icon } from "./Icon";

// Ported from the demo's #toast (Tailwind utilities). It rises above the product page's phone buy bar
// while that shows: the bar sets --toast-lift.
const BOX =
  "fixed bottom-[calc(20px_+_var(--toast-lift,0px))] left-[50%] bg-plum text-white py-3 px-[18px] rounded-[14px] z-80 flex gap-2.5 items-center [box-shadow:0_10px_30px_rgba(0,0,0,0.25)] max-w-[92vw] text-[15px]";
const ACTION = "text-[#ffb3cb] font-semibold whitespace-nowrap bg-transparent [border:0] p-1 underline";

export function Toast() {
  const msg = useToast();
  return (
    <div
      className={`${BOX} ${msg ? "[transform:translate(-50%,0)] visible [transition:transform_0.25s]" : "[transform:translate(-50%,140px)] invisible [transition:transform_0.25s,visibility_0s_0.25s]"}`}
      role="status"
      aria-live="polite"
    >
      {msg && (
        <>
          {msg.icon && <Icon name={msg.icon} />}
          <span>{msg.text}</span>
          {msg.action?.href && (
            <Link className={ACTION} href={msg.action.href} onClick={dismissToast}>
              {msg.action.label}
            </Link>
          )}
          {msg.action?.run && (
            <button
              type="button"
              className={ACTION}
              onClick={() => {
                dismissToast();
                msg.action!.run!();
              }}
            >
              {msg.action.label}
            </button>
          )}
          {msg.action?.event && (
            <button
              type="button"
              className={ACTION}
              onClick={() => {
                dismissToast();
                window.dispatchEvent(new Event(msg.action!.event!));
              }}
            >
              {msg.action.label}
            </button>
          )}
        </>
      )}
    </div>
  );
}
