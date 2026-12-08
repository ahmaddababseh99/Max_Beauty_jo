"use client";

import { useSyncExternalStore } from "react";

// A single polite status message at the bottom of the screen (demo #toast). Auto-hides after 2.8 s (5 s with an undo).

export interface ToastAction {
  label: string;
  href?: string;
  event?: string;
  /** runs on click (e.g. "undo" after removing from the wishlist) */
  run?: () => void;
}
export interface ToastMsg {
  id: number;
  text: string;
  icon?: "check" | "heart";
  action?: ToastAction;
}

let current: ToastMsg | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(msg: Omit<ToastMsg, "id">) {
  current = { ...msg, id: Date.now() };
  clearTimeout(timer);
  // an undo stays a little longer, so there's time to reach it
  timer = setTimeout(() => {
    current = null;
    emit();
  }, msg.action?.run ? 5000 : 2800);
  emit();
}

export function dismissToast() {
  clearTimeout(timer);
  current = null;
  emit();
}

export function useToast(): ToastMsg | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => null,
  );
}
