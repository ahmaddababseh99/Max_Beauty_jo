// Concerns and articles carry an `icon_svg` field in Strapi: the inner shapes of a 24×24 line icon.
// It is rendered as markup, so it is rebuilt from an allow-list of shape tags and attributes.
// Anything else (script, foreignObject, event handlers, href, url(), style…) is dropped.

const TAGS = new Set(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "g"]);
const ATTRS = new Set([
  "d", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "width", "height", "points",
  "transform", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity", "stroke-opacity",
]);
const SAFE_VALUE = /^[a-zA-Z0-9#.,\-\s()%]*$/;
const ATTR_RE = /([a-zA-Z-:]+)\s*=\s*("([^"]*)"|'([^']*)')/g;

export function sanitizeSvgFragment(input: string | null | undefined): string {
  if (!input) return "";
  let out = "";
  const open: string[] = [];
  for (const m of input.matchAll(/<\s*(\/?)\s*([a-zA-Z]+)([^>]*?)(\/?)\s*>/g)) {
    const [, closing, rawTag, rawAttrs, selfClose] = m;
    const tag = rawTag.toLowerCase();
    if (!TAGS.has(tag)) continue;
    if (closing) {
      const i = open.lastIndexOf(tag);
      if (i >= 0) {
        while (open.length > i) out += `</${open.pop()}>`;
      }
      continue;
    }
    const attrs: string[] = [];
    for (const a of rawAttrs.matchAll(ATTR_RE)) {
      const name = a[1].toLowerCase();
      const value = a[3] ?? a[4] ?? "";
      if (ATTRS.has(name) && SAFE_VALUE.test(value) && !/url\s*\(/i.test(value)) attrs.push(`${name}="${value}"`);
    }
    const tagStr = `<${tag}${attrs.length ? " " + attrs.join(" ") : ""}`;
    if (selfClose || tag !== "g") out += `${tagStr}/>`;
    else {
      out += `${tagStr}>`;
      open.push(tag);
    }
  }
  while (open.length) out += `</${open.pop()}>`;
  return out;
}
