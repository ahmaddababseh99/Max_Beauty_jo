"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/app/actions/newsletter";
import { useLocale, useT } from "@/components/LocaleProvider";

export interface NewsletterCopy {
  title: string;
  text: string | null;
  placeholder: string | null;
  button: string | null;
  successTitle: string | null;
  successText: string | null;
}

// the blush panel: text beside the form (stacked on phones and tablets)
const PANEL = "bg-blush rounded-[28px] p-[clamp(22px,4vw,44px)] [display:grid] grid-cols-[1.2fr_1fr] gap-6 items-center max-tab-l:grid-cols-[1fr]";
const TEXT = "note text-[16px] mt-2 mx-0 mb-0";

export function NewsletterForm({ copy }: { copy: NewsletterCopy }) {
  const t = useT();
  const locale = useLocale();
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribeNewsletter, { status: "idle" });

  if (state.status === "ok") {
    return (
      <div className={PANEL} role="status">
        <div>
          <h2>{copy.successTitle ?? copy.title}</h2>
          {copy.successText && <p className={TEXT}>{copy.successText}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className={PANEL}>
      <div>
        <h2>{copy.title}</h2>
        {copy.text && <p className={TEXT}>{copy.text}</p>}
      </div>
      <form
        className="flex gap-2 flex-wrap [&_input]:flex-1 [&_input]:min-w-[200px] [&_input]:min-h-12 [&_input]:rounded-[999px] [&_input]:border [&_input]:border-line [&_input]:bg-bg [&_input]:py-0 [&_input]:px-[18px] [&_input]:text-[16px] [&_input:focus]:border-acc [&_input:focus]:shadow-[0_0_0_3px_color-mix(in_srgb,var(--acc)_18%,transparent)] [&_input:focus]:[outline:0]"
        action={action}
        noValidate
      >
        <input type="hidden" name="locale" value={locale} />
        <input
          type="email"
          name="email"
          required
          dir="ltr"
          autoComplete="email"
          placeholder={copy.placeholder ?? undefined}
          aria-label={t.a11y.email}
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "nl-err" : undefined}
        />
        <button className="btn" disabled={pending}>
          {pending ? t.newsletter.sending : copy.button}
        </button>
        {state.status === "error" && (
          // the panel's paragraph size and top margin apply here too (they always won over the error line's own 14px / 0)
          <p id="nl-err" className="basis-full mt-2 mx-0 mb-0 text-bad text-[16px]" role="alert">
            {state.message}
          </p>
        )}
      </form>
    </div>
  );
}
