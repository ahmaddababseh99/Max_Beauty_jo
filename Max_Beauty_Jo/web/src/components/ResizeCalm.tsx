"use client";

import { useEffect } from "react";

/**
 * Marks the page while its window is being resized (`<html data-resizing>`, until 250 ms after the last resize), so
 * globals.css can switch transitions off: crossing a breakpoint flips the menu and filter drawers from their desktop
 * place to off-screen, and with their transitions on they slid across the screen for a moment (owner 2026-12-08).
 * The resize event runs before the browser restyles the page for the new size, so the mark is in place in time.
 * Only a change of width counts: phones fire "resize" when the address bar hides while scrolling.
 */
export function ResizeCalm() {
  useEffect(() => {
    const root = document.documentElement;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      root.setAttribute("data-resizing", "");
      clearTimeout(timer);
      timer = setTimeout(() => root.removeAttribute("data-resizing"), 250);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(timer);
      root.removeAttribute("data-resizing");
    };
  }, []);
  return null;
}
