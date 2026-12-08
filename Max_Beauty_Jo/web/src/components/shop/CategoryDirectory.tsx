import Link from "@/components/Link";
import { ProductImage } from "@/components/ProductImage";
import type { DepartmentVM } from "@/lib/catalog";
import { getT } from "@/lib/locale-server";
import { Icon } from "../Icon";
import { ChipFold } from "./ChipFold";

/** The photo tiles' shapes: the first tall beside two small ones on wide screens, three in a row ≤ 900px. */
const TILE = [
  "row-span-2 max-tab-l:row-span-1",
  "",
  "",
];

/**
 * /categories (owner 2026-12-08: "display all categories here, make a perfect layout and design"): the title, a jump
 * list of the departments, then one card per department in the Strapi order: three of its products as photos (one from
 * each of its biggest sub-categories), its name, counts, its sub-categories with products as two columns of rows, and
 * "تسوّق كل …". Nothing moves.
 */
export async function CategoryDirectory({ crumb, departments, subs, products }: {
  crumb: React.ReactNode;
  departments: DepartmentVM[];
  /** sub-categories with products, over all departments */
  subs: number;
  /** products in any department */
  products: number;
}) {
  const t = await getT();
  return (
    <div className="wrap pb-[clamp(56px,7vw,96px)]">
      {crumb}
      <header className="mt-2 mb-[clamp(20px,2.6vw,30px)]">
        <h1 className="page-title m-0">{t.categoriesPage.title}</h1>
        <p className="mt-2 mb-0 text-mut text-[17px] max-ph-l:text-[16px]">{t.categoriesPage.intro(departments.length, subs, products)}</p>
      </header>

      <nav aria-label={t.categoriesPage.jump} className="mb-[clamp(22px,3vw,36px)]">
        <ChipFold id="dept-jump" current={-1} className="list-none m-0 p-0 flex flex-wrap gap-2">
          {departments.map((d) => (
            <li key={d.slug} className="flex-none">
              <a
                href={`#d-${d.slug}`}
                className="inline-flex items-center gap-2 min-h-11 ps-4 pe-2 rounded-[999px] border border-line bg-card text-ink no-underline text-[15px] font-medium whitespace-nowrap [transition:border-color_0.2s,color_0.2s] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_45%,var(--line))] can-hover:hover:text-acc max-tab:gap-1.5 max-tab:ps-3.5 max-tab:pe-1.5 max-tab:text-[14px]"
              >
                {d.name}
                <span className="min-w-7 p-[1px_8px] rounded-[999px] bg-tile text-mut text-[12.5px] leading-[1.6] text-center [font-variant-numeric:tabular-nums] max-tab:min-w-6 max-tab:px-1.5 max-tab:text-[12px]">
                  {d.count}
                  <span className="sr-only"> {t.categoriesPage.productsSr}</span>
                </span>
              </a>
            </li>
          ))}
        </ChipFold>
      </nav>

      <div className="[display:grid] gap-[clamp(16px,2vw,26px)]">
        {departments.map((d, di) => (
          <section
            key={d.slug}
            id={`d-${d.slug}`}
            aria-labelledby={`d-${d.slug}-h`}
            className="scroll-mt-[150px] rounded-[28px] border border-line bg-card overflow-hidden [display:grid] grid-cols-[minmax(0,5fr)_minmax(0,7fr)] max-tab-l:grid-cols-1 max-tab-l:rounded-[24px]"
          >
            {d.photos.length > 0 && (
              // the same address as the heading's link, so it is left out of the tab order and the screen-reader tree
              <Link
                href={`/categories/${d.slug}`}
                tabIndex={-1}
                aria-hidden="true"
                className="group bg-blush2 p-[clamp(12px,1.6vw,18px)] [display:grid] gap-[clamp(8px,1vw,12px)] grid-cols-[1.35fr_1fr] grid-rows-[1fr_1fr] min-h-[300px] max-tab-l:min-h-0 max-tab-l:grid-cols-3 max-tab-l:grid-rows-1"
                style={d.photos.length < 3 ? { gridTemplateColumns: d.photos.length === 1 ? "1fr" : "1fr 1fr", gridTemplateRows: "1fr" } : undefined}
              >
                {d.photos.map((p, i) => (
                  <span
                    key={p.slug}
                    className={`relative block rounded-[20px] bg-white overflow-hidden max-tab-l:aspect-square max-tab-l:rounded-[16px] ${d.photos.length === 3 ? TILE[i] : ""}`}
                  >
                    <span className="absolute inset-[12%] block">
                      <ProductImage
                        image={p.image}
                        bottle={p.bottle}
                        alt=""
                        sizes="(max-width: 900px) 30vw, 300px"
                        priority={di === 0 && i === 0}
                        className="can-hover:[transition:transform_0.3s_var(--ease)] can-hover:group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    </span>
                  </span>
                ))}
              </Link>
            )}

            <div className={`flex flex-col gap-4 p-[clamp(20px,2.8vw,36px)] max-ph-l:p-5 ${d.photos.length === 0 ? "col-span-full" : ""}`}>
              <div>
                <h2 id={`d-${d.slug}-h`} className="m-0 text-[clamp(22px,2.2vw,28px)]">
                  <Link href={`/categories/${d.slug}`} className="text-ink no-underline can-hover:hover:text-acc">
                    {d.name}
                  </Link>
                </h2>
                <p className="mt-1 mb-0 text-mut text-[15px]">
                  {t.catMenu.count(d.count)}
                  {d.children.length > 0 && <> · {t.catMenu.subs(d.children.length)}</>}
                  {d.brands > 0 && <> · {t.categoriesPage.brands(d.brands)}</>}
                </p>
              </div>

              {d.children.length > 0 ? (
                <ul className="list-none m-0 p-0 [display:grid] grid-cols-2 gap-x-[clamp(14px,2vw,28px)] [border-top:1px_solid_var(--line)]">
                  {d.children.map((k) => (
                    <li key={k.slug} className="min-w-0 border-b border-line">
                      <Link
                        href={`/categories/${k.slug}`}
                        className="flex items-center justify-between gap-3 min-h-12 py-2 text-ink no-underline text-[15.5px] leading-[1.5] can-hover:hover:text-acc max-ph-l:text-[14.5px] max-ph-l:gap-2"
                      >
                        <span className="min-w-0">{k.name}</span>
                        <span className="flex-none text-mut text-[13.5px] [font-variant-numeric:tabular-nums]">
                          {k.count}
                          <span className="sr-only"> {t.categoriesPage.productsSr}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                d.count === 0 && <p className="m-0 text-mut">{t.catMenu.soon}</p>
              )}

              <div className="mt-auto pt-1">
                <Link href={`/categories/${d.slug}`} className="btn max-ph-l:w-full">
                  {t.catMenu.all(d.name)}
                  <Icon name="chev" className="size-[18px] [transform:rotate(var(--fwd))]" />
                </Link>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
