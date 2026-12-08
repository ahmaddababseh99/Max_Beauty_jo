import type { BottleVM } from "@/lib/mappers";

// Port of the demo's pinner(): draws the product from bottle_shape / body_color / label_color
// when it has no photo. Renders inner SVG content for a 200×200 viewBox.

const LABEL_BOX: Record<BottleVM["shape"], [number, number, number]> = {
  pump: [66, 96, 68], tube: [66, 62, 68], dropper: [64, 100, 72], jar: [44, 122, 112], spray: [70, 100, 60], bottle: [62, 98, 76],
};
const ST = { stroke: "rgba(0,0,0,.1)", strokeWidth: 1.5 };
const HI = { fill: "#fff", opacity: 0.55 };

function Body({ shape, b, l }: { shape: BottleVM["shape"]; b: string; l: string }) {
  switch (shape) {
    case "pump":
      return (<><rect x="108" y="16" width="24" height="7" rx="3.5" fill={l} /><rect x="92" y="18" width="16" height="22" rx="3" fill={l} /><rect x="84" y="38" width="32" height="14" rx="4" fill={l} /><rect x="66" y="50" width="68" height="130" rx="18" fill={b} {...ST} /><rect x="73" y="60" width="5" height="30" rx="2.5" {...HI} /></>);
    case "tube":
      return (<><rect x="58" y="22" width="84" height="12" rx="2" fill={b} {...ST} /><path d="M60 32h80l-10 120H70z" fill={b} {...ST} /><rect x="77" y="150" width="46" height="30" rx="7" fill={l} /><rect x="70" y="112" width="5" height="30" rx="2.5" {...HI} /></>);
    case "dropper":
      return (<><rect x="89" y="12" width="22" height="34" rx="11" fill="#2d2a2e" /><rect x="80" y="42" width="40" height="20" rx="4" fill={l} /><rect x="64" y="60" width="72" height="120" rx="14" fill={b} {...ST} /><rect x="71" y="150" width="5" height="22" rx="2.5" {...HI} /></>);
    case "jar":
      return (<><rect x="40" y="76" width="120" height="30" rx="8" fill={l} /><rect x="44" y="102" width="112" height="78" rx="16" fill={b} {...ST} /><rect x="52" y="168" width="40" height="4" rx="2" {...HI} /></>);
    case "spray":
      return (<><rect x="90" y="16" width="20" height="16" rx="4" fill="#c9c4c8" /><rect x="76" y="30" width="48" height="26" rx="8" fill={l} /><rect x="70" y="54" width="60" height="126" rx="12" fill={b} {...ST} /><rect x="76" y="150" width="5" height="22" rx="2.5" {...HI} /></>);
    default:
      return (<><rect x="80" y="22" width="40" height="30" rx="6" fill={l} /><rect x="62" y="50" width="76" height="130" rx="20" fill={b} {...ST} /><rect x="69" y="152" width="5" height="20" rx="2.5" {...HI} /></>);
  }
}

/** Inner content of a 0 0 200 200 SVG. */
export function BottleArt({ bottle }: { bottle: BottleVM }) {
  const [x, y, w] = LABEL_BOX[bottle.shape] ?? LABEL_BOX.bottle;
  const brand = bottle.brand.toUpperCase();
  const name = bottle.nameEn.length > 24 ? `${bottle.nameEn.slice(0, 23)}…` : bottle.nameEn;
  const fit = (t: string, px: number) => (t.length * px > w - 10 ? { textLength: w - 10, lengthAdjust: "spacingAndGlyphs" as const } : {});
  return (
    <>
      <ellipse cx="100" cy="184" rx="50" ry="6" fill="rgba(40,10,25,.13)" />
      <Body shape={bottle.shape} b={bottle.body} l={bottle.label} />
      <rect x={x} y={y} width={w} height="44" fill={bottle.label} />
      <text x="100" y={y + 18} textAnchor="middle" direction="ltr" fontFamily="Arial,sans-serif" fontWeight="700" fontSize="9.5" fill="#fff" {...fit(brand, 6.6)}>{brand}</text>
      <text x="100" y={y + 33} textAnchor="middle" direction="ltr" fontFamily="Arial,sans-serif" fontSize="7" fill="#fff" opacity=".92" {...fit(name, 3.9)}>{name}</text>
    </>
  );
}

export function Bottle({ bottle, className }: { bottle: BottleVM; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <BottleArt bottle={bottle} />
    </svg>
  );
}
