"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLocalePath } from "./LocaleProvider";

/** next/link that keeps the visitor in their language: internal paths get "/en" on English pages. Use it for every
 *  internal link (paths from Strapi and from code are written without the language). */
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const lp = useLocalePath();
  const to = typeof href === "string" ? lp(href) : href.pathname ? { ...href, pathname: lp(href.pathname) } : href;
  return <NextLink href={to} {...rest} />;
}
