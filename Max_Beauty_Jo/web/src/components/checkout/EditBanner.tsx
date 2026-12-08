"use client";

import { endEdit, type EditSession } from "@/lib/saved";
import { toast } from "@/lib/toast";
import { Icon } from "../Icon";
import { useT } from "@/components/LocaleProvider";

/** Shown in the cart and at checkout while a placed order is being edited: the "editing order NA-…" strip. */
export function EditBanner({ edit, locked = false, hint = true, onCancel }: { edit: EditSession; locked?: boolean; hint?: boolean; onCancel?: () => void }) {
  const t = useT();
  const cancel = () => {
    endEdit();
    toast({ text: t.edit.cancelled });
    onCancel?.();
  };
  return (
    <div
      className="[display:grid] grid-cols-[auto_minmax(0,1fr)] gap-y-1 gap-x-2.5 [align-items:start] bg-blush2 border-y border-e border-s-4 border-y-line border-e-line border-s-acc rounded-[14px] py-3 px-3.5 text-[14.5px]"
      role="status"
    >
      <Icon name="pencil" className="text-acc size-5 mt-[3px]" />
      <p className="m-0 col-[2] font-semibold">
        {t.edit.banner} <bdi dir="ltr">{edit.number}</bdi>
      </p>
      {locked ? (
        <p className="m-0 col-[2] text-bad text-[14px]">{t.edit.lockedNote}</p>
      ) : (
        hint && <p className="m-0 col-[2] text-mut text-[13.5px] leading-[1.6]">{t.edit.hint}</p>
      )}
      <div className="col-[2] flex gap-2 flex-wrap mt-1.5">
        <button type="button" className="btn ghost sm" onClick={cancel}>{t.edit.cancel}</button>
      </div>
    </div>
  );
}
