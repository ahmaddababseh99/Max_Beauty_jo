import Link from "@/components/Link";
import type { ReactNode } from "react";
import { safeHref } from "@/lib/mappers";
import type { RichText as RichTextVM } from "@/lib/mappers";

// Renders Strapi "blocks" rich text. Only known block and inline types are rendered;
// links go through safeHref, so javascript: and similar URLs are dropped.

type Node = { type?: string; text?: string; url?: string; level?: number; format?: string; children?: Node[]; bold?: boolean; italic?: boolean; underline?: boolean; strikethrough?: boolean; code?: boolean; image?: { url?: string; alternativeText?: string } };

function inline(nodes: Node[] | undefined): ReactNode[] {
  return (nodes ?? []).map((n, i) => {
    if (n.type === "link") {
      const href = safeHref(n.url);
      const kids = inline(n.children);
      if (!href) return <span key={i}>{kids}</span>;
      return href.startsWith("/") ? <Link key={i} href={href}>{kids}</Link> : <a key={i} href={href} rel="noopener noreferrer" target="_blank">{kids}</a>;
    }
    let el: ReactNode = n.text ?? "";
    if (n.code) el = <code>{el}</code>;
    if (n.bold) el = <strong>{el}</strong>;
    if (n.italic) el = <em>{el}</em>;
    if (n.underline) el = <u>{el}</u>;
    if (n.strikethrough) el = <s>{el}</s>;
    return <span key={i}>{el}</span>;
  });
}

function block(n: Node, i: number, headingOffset: number): ReactNode {
  switch (n.type) {
    case "paragraph":
      return <p key={i}>{inline(n.children)}</p>;
    case "heading": {
      const level = Math.min(6, Math.max(2, (n.level ?? 2) + headingOffset));
      const H = `h${level}` as "h2";
      return <H key={i}>{inline(n.children)}</H>;
    }
    case "list": {
      const items = (n.children ?? []).map((li, k) => <li key={k}>{inline(li.children)}</li>);
      return n.format === "ordered" ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>;
    }
    case "quote":
      return <blockquote key={i}>{inline(n.children)}</blockquote>;
    case "code":
      return <pre key={i}><code>{(n.children ?? []).map((c) => c.text ?? "").join("")}</code></pre>;
    default:
      return null;
  }
}

/** headingOffset: shifts Strapi heading levels so they nest under the page's own headings. */
export function RichText({ blocks, headingOffset = 1 }: { blocks: RichTextVM; headingOffset?: number }) {
  return <>{(blocks as Node[]).map((b, i) => block(b, i, headingOffset))}</>;
}

/** True when the blocks contain any visible text. */
export const hasText = (blocks: RichTextVM) => /"text":"[^"]*\S/.test(JSON.stringify(blocks));
