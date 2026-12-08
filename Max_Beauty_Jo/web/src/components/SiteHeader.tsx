"use client";

import Image from "next/image";
import Link from "@/components/Link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { MenuColumn, NavItem, SiteChrome } from "@/lib/mappers";
import { OPEN_CART_EVENT } from "@/lib/events";
import { useSaved } from "@/lib/saved";
import { BrandsWall } from "./BrandsWall";
import { CategoriesMenu } from "./CategoriesMenu";
import { Icon } from "./Icon";
import { SearchBox } from "./SearchBox";
import { useLocale, useLocalPathname, useT } from "@/components/LocaleProvider";
import { switchLocale } from "@/lib/locale";
import type { Locale } from "@/messages";

type HeaderProps = Pick<SiteChrome, "siteName" | "siteNameEn" | "logo" | "logoDark" | "searchPlaceholder" | "nav">;

/* Look and tokens from the approved demo. Radii marked `not-focus-visible:` give way to the site's :focus-visible ring
   (6px corners), which won over them before the move to Tailwind and still does. */

// the logo (row 1, and the drawer's head)
const LOGO =
  "flex flex-none items-baseline gap-2 py-[7px] font-head text-[30px] font-bold leading-none text-acc no-underline max-tab-l:me-auto"; // py: 44px tap target, same look
const LOGO_IMG = "h-9 w-auto max-tab-l:h-7";

// round icon button (menu, close)
const IB =
  "relative items-center justify-center size-11 flex-none not-focus-visible:rounded-[50%] [border:0] text-inherit no-underline active:[transform:translateY(1px)]";

// labelled actions: track order · wishlist · cart (and language); icons only from 1100px down
const ACT =
  "inline-flex items-center gap-2 min-h-11 py-0 px-3 not-focus-visible:rounded-[999px] [border:0] bg-transparent text-inherit no-underline text-[14px] font-medium cursor-pointer transition-[background] duration-150 hover:bg-blush2 active:[transform:translateY(1px)] [&_.ico]:size-[22px] max-lap:p-0 max-lap:w-11 max-lap:justify-center";
// on phones these live in the drawer, with their names
const ACT_S = `${ACT} max-tab-l:hidden`;
const ACT_LABEL = "whitespace-nowrap max-lap:hidden";
const ICW = "relative inline-grid";
const BADGE =
  "absolute top-[-7px] inset-e-[-10px] [display:grid] place-items-center min-w-[19px] h-[19px] py-0 px-1 rounded-[10px] bg-acc text-acc-ink text-[11px] not-italic font-bold leading-none";

// drawer only: wishlist · track order · language, with their names
const TOOL =
  "max-tab-l:flex max-tab-l:items-center max-tab-l:gap-3 max-tab-l:min-h-[50px] max-tab-l:py-0 max-tab-l:px-3.5 max-tab-l:not-focus-visible:rounded-[14px] max-tab-l:text-ink max-tab-l:no-underline max-tab-l:text-[15.5px] max-tab-l:font-medium max-tab-l:hover:bg-blush2 max-tab-l:[&_.ico]:size-[21px] max-tab-l:[&_.ico]:flex-none max-tab-l:[&_.ico]:text-acc";
const TOOL_COUNT =
  "max-tab-l:ms-auto max-tab-l:min-w-6 max-tab-l:h-6 max-tab-l:py-0 max-tab-l:px-[7px] max-tab-l:rounded-[12px] max-tab-l:bg-acc max-tab-l:text-acc-ink max-tab-l:text-[12.5px] max-tab-l:not-italic max-tab-l:font-bold max-tab-l:leading-[24px] max-tab-l:text-center";

/**
 * Sticky header. Row 1 is laid out after beautyboxjo.com (owner's request 2026-12-04), row 2 after sifsaf.com
 * (owner's request 2026-12-05):
 *   row 1  logo · wide search with its button · track order / wishlist / cart with labels
 *   row 2  a full-width tinted band: the categories menu ("تسوّق الآن") as a filled block first, opening the
 *          category explorer (CategoriesMenu), then the other Strapi nav items
 * The announcement bar above it (AnnouncementBar) scrolls away.
 * Phones and tablets (≤ 900px; simplified 2026-12-08, owner: "the navbar is way too cluttered … simple, user-friendly,
 * intuitive"): row 1 is only menu · logo · cart, with the search under it. Row 2 becomes the drawer: a short list
 * (the Strapi items in their order; the categories and brands menus are rows with an arrow that open their own screen,
 * with "رجوع" back to the list), then wishlist, track order and language with their names.
 */
export function SiteHeader({ siteName, siteNameEn, logo, logoDark, searchPlaceholder, nav }: HeaderProps) {
  const t = useT();
  const [drawer, setDrawer] = useState(false);
  // the drawer slides only when the visitor opens or closes it: a window narrowed past 900px used to show it sliding
  // away for a moment (owner 2026-12-08: "don't display the menu bar before anyone clicks the burger")
  const [slide, setSlide] = useState(false);
  const [mega, setMega] = useState<number | null>(null);
  // a menu just closed (link followed, button pressed again, Escape) stays hidden until the mouse leaves it,
  // so the CSS hover / focus-within rules don't keep it on screen
  const [shut, setShut] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  // the drawer shows one menu's own screen (categories, brands) instead of the list
  const deep = drawer && mega !== null;
  const saved = useSaved();
  const cartCount = saved.cart.reduce((n, c) => n + c.qty, 0);
  const wishCount = saved.wish.length;

  const closeAll = useCallback(() => {
    setMega(null);
    setSlide(true);
    setDrawer((was) => {
      if (was) menuBtn.current?.focus();
      return false;
    });
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAll();
    const onDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMega(null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [closeAll]);

  useEffect(() => {
    if (drawer) closeBtn.current?.focus();
  }, [drawer]);

  // once the drawer has slid shut, it stops animating (until the next open or close)
  useEffect(() => {
    if (drawer || !slide) return;
    const id = setTimeout(() => setSlide(false), 300);
    return () => clearTimeout(id);
  }, [drawer, slide]);

  // a menu's screen opened in the drawer: focus goes to its back button
  useEffect(() => {
    if (deep) backBtn.current?.focus();
  }, [deep, mega]);

  // back from a menu's screen to the list; focus returns to that menu's row
  const back = () => {
    const i = mega;
    setMega(null);
    requestAnimationFrame(() => navRef.current?.querySelector<HTMLButtonElement>(`[data-mm="${i}"] > button`)?.focus());
  };

  // any link followed inside the nav closes the menus and the drawer
  const onNavClick = (e: React.MouseEvent) => {
    const link = (e.target as HTMLElement).closest("a");
    if (!link) return;
    setMega(null);
    setSlide(true);
    setDrawer(false);
    const item = link.closest<HTMLElement>("[data-mm]");
    if (item) {
      setShut(Number(item.dataset.mm));
      // focus leaves the menu for the page content (also ends :focus-within)
      document.getElementById("view")?.focus({ preventScroll: true });
    }
  };

  // Escape inside a menu closes it and returns focus to its button
  const onNavKey = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape") return;
    const item = (e.target as HTMLElement).closest<HTMLElement>("[data-mm]");
    if (!item) return;
    setShut(Number(item.dataset.mm));
    item.querySelector<HTMLButtonElement>(":scope > button")?.focus();
  };

  const logoEl = <LogoArt logo={logo} logoDark={logoDark} siteName={siteName} siteNameEn={siteNameEn} priority />;

  return (
    // The frosted background sits on ::before: backdrop-filter on the header itself would become the containing block
    // of the fixed mobile drawer and scrim, cutting them to the header's height (a bug the demo also has).
    // overflow-x: clip: the full-width line above the nav row must not widen the page.
    <header
      className={`sticky top-0 z-40 border-b border-b-line transition-[box-shadow] duration-250 overflow-x-clip before:content-[''] before:absolute before:inset-0 before:-z-1 before:pointer-events-none before:bg-[color-mix(in_srgb,var(--bg)_94%,transparent)] before:[backdrop-filter:blur(10px)] ${scrolled ? "shadow-[0_6px_24px_rgba(40,10,25,0.08)]" : ""}`}
    >
      {/* row 1; on phones: menu · logo · cart, the search under it (track order and language moved into the drawer) */}
      <div className="wrap flex items-center gap-4 py-3.5 max-tab-l:flex-wrap max-tab-l:gap-1.5 max-tab-l:pt-2 max-tab-l:pb-2.5">
        <button
          ref={menuBtn}
          type="button"
          className={`${IB} hidden max-tab-l:inline-flex bg-transparent hover:bg-blush2`}
          aria-label={t.a11y.openMenu}
          aria-expanded={drawer}
          aria-controls="main-nav"
          onClick={() => {
            setMega(null);
            setSlide(true);
            setDrawer(true);
          }}
        >
          <Icon name="menu" />
        </button>
        <Link href="/" className={LOGO}>
          {logoEl}
        </Link>
        <SearchBox placeholder={searchPlaceholder} />
        <div className="flex flex-none items-center gap-0.5">
          {/* on phones these two live in the drawer, with their names */}
          <Suspense fallback={<LanguageLink path="/" className={ACT_S} />}>
            <LanguageLinkAtPath className={ACT_S} />
          </Suspense>
          <Link className={ACT_S} href="/track-order" aria-label={t.a11y.trackOrder}>
            <Icon name="truck" />
            <span className={ACT_LABEL} aria-hidden="true">{t.a11y.trackOrder}</span>
          </Link>
          <Link className={ACT_S} href="/wishlist" aria-label={`${t.a11y.wishlist}${wishCount ? ` (${wishCount})` : ""}`}>
            <span className={ICW}>
              <Icon name="heart" />
              {wishCount > 0 && <i className={BADGE} aria-hidden="true">{wishCount}</i>}
            </span>
            <span className={ACT_LABEL} aria-hidden="true">{t.a11y.wishlist}</span>
          </Link>
          <button
            type="button"
            className={ACT}
            aria-label={`${t.a11y.cart}${cartCount ? ` (${cartCount})` : ""}`}
            onClick={() => window.dispatchEvent(new Event(OPEN_CART_EVENT))}
          >
            <span className={ICW}>
              <Icon name="bag" />
              {cartCount > 0 && <i className={BADGE} aria-hidden="true">{cartCount}</i>}
            </span>
            <span className={ACT_LABEL} aria-hidden="true">{t.a11y.cart}</span>
          </button>
        </div>
      </div>

      {/* row 2: a full-width tinted band (after sifsaf.com); its tint is ::before, stretched to the window's width.
          ≤ 900px it is the drawer (simplified 2026-12-08, owner: "too cluttered … simple, user-friendly, intuitive"):
          a short list; the categories / brands menus are rows with an arrow that open their own screen (`deep`, set
          as data-deep for the rows' styles); then wishlist, track order and language with their names. While it is
          open the page behind doesn't scroll (the rule on html). */}
      <nav
        ref={navRef}
        id="main-nav"
        data-deep={deep || undefined}
        className={`wrap group/mainnav relative flex flex-wrap items-stretch gap-0.5 py-0 [--band:color-mix(in_srgb,var(--acc)_11%,var(--card))] [--bandInk:color-mix(in_srgb,var(--acc)_72%,var(--ink))] text-(--bandInk) before:content-[''] before:absolute before:inset-y-0 before:inset-x-[calc(50%_-_50vw)] before:-z-1 before:bg-(--band) max-tab-l:before:hidden max-tab-l:fixed max-tab-l:top-0 max-tab-l:bottom-0 max-tab-l:inset-s-0 max-tab-l:z-60 max-tab-l:w-[min(360px,88vw)] max-tab-l:flex-col max-tab-l:flex-nowrap max-tab-l:items-stretch max-tab-l:gap-0.5 max-tab-l:pt-0 max-tab-l:px-3.5 max-tab-l:pb-[calc(20px_+_env(safe-area-inset-bottom))] max-tab-l:overflow-y-auto max-tab-l:overscroll-contain max-tab-l:bg-card max-tab-l:text-ink max-tab-l:shadow-[0_0_40px_rgba(0,0,0,0.2)] motion-reduce:transition-none ${
          drawer
            ? `max-tab-l:[transform:none] max-tab-l:visible max-tab-l:[html:has(&)]:overflow-hidden ${slide ? "max-tab-l:motion-safe:[transition:transform_0.25s]" : ""}`
            : `max-tab-l:[transform:translateX(calc(-105%_*_var(--x-fwd)))] max-tab-l:invisible ${slide ? "max-tab-l:motion-safe:[transition:transform_0.25s,visibility_0s_0.25s]" : ""}`
        }`}
        aria-label={t.a11y.mainNav}
        onClick={onNavClick}
        onKeyDown={onNavKey}
      >
        {/* drawer head: logo (or "رجوع" on a menu's screen) · close; stays on top while the list scrolls */}
        <div className="hidden max-tab-l:sticky max-tab-l:top-0 max-tab-l:z-2 max-tab-l:flex max-tab-l:justify-between max-tab-l:items-center max-tab-l:gap-3 max-tab-l:min-h-16 max-tab-l:mt-0 max-tab-l:-mx-3.5 max-tab-l:mb-2 max-tab-l:py-0 max-tab-l:px-3.5 max-tab-l:bg-card max-tab-l:border-b max-tab-l:border-b-line">
          {deep ? (
            <button
              ref={backBtn}
              type="button"
              className="max-tab-l:inline-flex max-tab-l:items-center max-tab-l:gap-1 max-tab-l:min-h-11 max-tab-l:py-0 max-tab-l:ps-2 max-tab-l:pe-4 max-tab-l:[border:0] max-tab-l:not-focus-visible:rounded-[999px] max-tab-l:bg-tile max-tab-l:text-ink max-tab-l:text-[15px] max-tab-l:font-semibold max-tab-l:cursor-pointer max-tab-l:hover:bg-blush max-tab-l:[&_.ico]:size-[18px] max-tab-l:[&_.ico]:[transform:rotate(calc(var(--fwd)_+_180deg))]"
              onClick={back}
            >
              <Icon name="chev" />
              {t.a11y.menuBack}
            </button>
          ) : (
            <Link href="/" className={LOGO}>
              <LogoArt logo={logo} logoDark={logoDark} siteName={siteName} siteNameEn={null} />
            </Link>
          )}
          <button
            ref={closeBtn}
            type="button"
            className={`${IB} inline-flex bg-transparent hover:bg-blush2 max-tab-l:bg-tile max-tab-l:hover:bg-blush max-tab-l:[&_.ico]:size-5`}
            aria-label={t.a11y.closeMenu}
            onClick={closeAll}
          >
            <Icon name="x" />
          </button>
        </div>
        <Suspense fallback={<NavItems items={nav} pathname={null} open={mega} setOpen={setMega} shut={shut} setShut={setShut} />}>
          <NavItemsAtPath items={nav} open={mega} setOpen={setMega} shut={shut} setShut={setShut} />
        </Suspense>
        {/* drawer only: what row 1 keeps as bare icons on wide screens, here with their names */}
        <div className="hidden max-tab-l:flex max-tab-l:flex-col max-tab-l:gap-0.5 max-tab-l:mt-2.5 max-tab-l:pt-2.5 max-tab-l:border-t max-tab-l:border-t-line max-tab-l:group-data-deep/mainnav:hidden">
          <Link className={TOOL} href="/wishlist" aria-label={`${t.a11y.wishlist}${wishCount ? ` (${wishCount})` : ""}`}>
            <Icon name="heart" />
            <span aria-hidden="true">{t.a11y.wishlist}</span>
            {wishCount > 0 && <i className={TOOL_COUNT} aria-hidden="true">{wishCount}</i>}
          </Link>
          <Link className={TOOL} href="/track-order">
            <Icon name="truck" />
            {t.a11y.trackOrder}
          </Link>
          <Suspense fallback={<LanguageLink path="/" className={TOOL} named />}>
            <LanguageLinkAtPath className={TOOL} named />
          </Suspense>
        </div>
      </nav>
      {/* backdrop: pointer convenience only; keyboard users close with Escape or the close button */}
      <div
        aria-hidden="true"
        className={`hidden max-tab-l:block max-tab-l:fixed max-tab-l:inset-0 max-tab-l:z-55 max-tab-l:bg-[rgba(20,6,14,0.45)] max-tab-l:transition-[opacity] max-tab-l:duration-200 ${
          drawer ? "max-tab-l:opacity-100 max-tab-l:pointer-events-auto" : "max-tab-l:opacity-0 max-tab-l:pointer-events-none"
        }`}
        onClick={closeAll}
      />
    </header>
  );
}

/**
 * The store's logo from Strapi (Global → Logo / Logo (dark)); with a dark version, the one that matches the colour
 * scheme shows (the other is display: none, so screen readers get one). Without a logo, the site name as text.
 */
function LogoArt({ logo, logoDark, siteName, siteNameEn, priority }: Pick<HeaderProps, "logo" | "logoDark" | "siteName" | "siteNameEn"> & { priority?: boolean }) {
  if (!logo) {
    return (
      <>
        {siteName}
        {/* the Latin tagline under the Arabic name; on the English site the name already is that */}
        {siteNameEn && siteNameEn.toLowerCase() !== siteName.toLowerCase() && (
          <small className="font-body font-semibold text-[11px] leading-none text-mut">{siteNameEn}</small>
        )}
      </>
    );
  }
  return (
    <>
      {/* light / dark logo: the one for the current colour scheme (system setting, or data-theme on <html>) */}
      <Image
        className={`${LOGO_IMG} block ${logoDark ? "[@media(prefers-color-scheme:dark)]:[:root:not([data-theme=light])_&]:hidden [:root[data-theme=dark]_&]:hidden" : ""}`}
        src={logo.url}
        alt={logo.alt}
        width={logo.width}
        height={logo.height}
        sizes="200px"
        priority={priority}
      />
      {logoDark && (
        <Image
          className={`${LOGO_IMG} hidden [@media(prefers-color-scheme:dark)]:[:root:not([data-theme=light])_&]:block [:root[data-theme=dark]_&]:block`}
          src={logoDark.url}
          alt={logoDark.alt}
          width={logoDark.width}
          height={logoDark.height}
          sizes="200px"
        />
      )}
    </>
  );
}

interface NavItemsProps {
  items: NavItem[];
  open: number | null;
  setOpen: (i: number | null) => void;
  shut: number | null;
  setShut: (i: number | null) => void;
}

function NavItemsAtPath(props: NavItemsProps) {
  return <NavItems {...props} pathname={useLocalPathname()} />;
}

/**
 * The same page in the other language. A plain link (full page load): the page direction and fonts change.
 * `named`: the language's name is always shown and is the link's name (the drawer); else it hides on narrow screens.
 */
function LanguageLink({ path, className, named }: { path: string; className: string; named?: boolean }) {
  const t = useT();
  const other: Locale = useLocale() === "ar" ? "en" : "ar";
  return (
    <a
      className={className}
      href={switchLocale(path, other)}
      hrefLang={other}
      lang={other}
      aria-label={named ? undefined : t.language.otherLabel}
      // keep the filters / search of the current page (the query string isn't known while rendering)
      onClick={(e) => {
        e.currentTarget.href = switchLocale(path + window.location.search + window.location.hash, other);
      }}
    >
      <Icon name="globe" />
      {named ? t.language.other : <span className={ACT_LABEL} aria-hidden="true">{t.language.other}</span>}
    </a>
  );
}

function LanguageLinkAtPath(props: { className: string; named?: boolean }) {
  return <LanguageLink path={useLocalPathname()} {...props} />;
}

/* A row of the nav band: on desktop a link / menu button in the band; ≤ 900px a drawer row (the Strapi items in their
   order, one per line; the highlighted one in the accent colour, the current page blush). */
const NL =
  "inline-flex items-center gap-1 min-h-[50px] py-0 [border:0] no-underline cursor-pointer [transition:background_0.2s,color_0.2s] max-tab-l:flex max-tab-l:justify-between max-tab-l:gap-3 max-tab-l:w-full max-tab-l:min-h-[52px] max-tab-l:not-focus-visible:rounded-[14px] max-tab-l:text-start";
// the same, hidden in the drawer (≤ 900px): the brands menu's button, which a link replaces there
const NL_DESKTOP = NL.replace("max-tab-l:flex ", "max-tab-l:hidden ");
const NL_PLAIN = "px-3.5 text-[15.5px] max-tab-l:text-[16px]";
const NL_INK = "text-inherit font-medium max-tab-l:text-ink max-tab-l:font-semibold";
const NL_HL = "text-acc font-bold max-tab-l:font-semibold"; // highlighted (Strapi `highlight`)
const NL_BG = "bg-transparent hover:bg-[color-mix(in_srgb,var(--acc)_9%,transparent)] max-tab-l:hover:bg-blush2";
const NL_ON = "shadow-[inset_0_-3px_0_var(--acc)] max-tab-l:shadow-none max-tab-l:bg-blush"; // the current page
const NL_BG_OPEN = "bg-[color-mix(in_srgb,var(--acc)_9%,transparent)] max-tab-l:bg-transparent"; // its menu is open
// "تسوّق الآن": a filled block at the start of the band; the first row of the drawer, filled
const SHOP = "me-2 px-[26px] text-[16px] font-bold text-acc-ink max-tab-l:m-[0_0_6px] max-tab-l:px-4";
const SHOP_BG =
  "bg-acc hover:bg-[color-mix(in_srgb,var(--acc)_86%,#000)] max-tab-l:hover:bg-[color-mix(in_srgb,var(--acc)_88%,#000)]";
const SHOP_BG_OPEN =
  "bg-[color-mix(in_srgb,var(--acc)_86%,#000)] max-tab-l:bg-acc max-tab-l:hover:bg-[color-mix(in_srgb,var(--acc)_88%,#000)]";
// a menu button's chevron (turned over while its menu is open); in the drawer an arrow pointing forward to the menu's
// screen. "تسوّق الآن" shows it only as a drawer row.
const MM_ICO =
  "[&_.ico]:size-4 [&_.ico]:[transition:transform_0.2s] max-tab-l:[&_.ico]:block max-tab-l:[&_.ico]:flex-none max-tab-l:[&_.ico]:size-[18px] max-tab-l:[&_.ico]:[transform:rotate(var(--fwd))]";
// the open menu's button: hidden on its own drawer screen
const MM_OPEN = "[&_.ico]:[transform:rotate(180deg)] max-tab-l:group-data-deep/mainnav:hidden";
// drawer only: the menu's title on its own screen
const DEEP_TITLE =
  "max-tab-l:group-data-deep/mainnav:block max-tab-l:group-data-deep/mainnav:mt-1.5 max-tab-l:group-data-deep/mainnav:mx-1 max-tab-l:group-data-deep/mainnav:mb-2.5 max-tab-l:group-data-deep/mainnav:font-head max-tab-l:group-data-deep/mainnav:text-[21px] max-tab-l:group-data-deep/mainnav:font-semibold max-tab-l:group-data-deep/mainnav:leading-[1.35] max-tab-l:group-data-deep/mainnav:text-ink";

/* The menus' panels (position only; what is inside is the menu component's own). They hang from the band's bottom
   edge (square top corners); ≤ 900px each is the content of its own drawer screen. */
// "تسوّق الآن": the category explorer inside it is CategoriesMenu
const CATS =
  "absolute top-full inset-x-[max(4vw,16px)] z-45 max-h-[calc(100vh_-_180px)] overflow-y-auto overscroll-contain p-4 text-ink bg-card border-x border-b border-x-line border-b-line rounded-[0_0_24px_24px] shadow-[0_24px_60px_rgba(40,10,25,0.16)] animate-[siteHeader-dd_0.18s_ease-out] motion-reduce:animate-none max-tab-l:static max-tab-l:max-h-none max-tab-l:overflow-visible max-tab-l:p-0 max-tab-l:[border:0] max-tab-l:rounded-none max-tab-l:shadow-none max-tab-l:animate-none";
// "الماركات": the logo wall inside it is BrandsWall
const BRANDS_MENU =
  "absolute top-full inset-x-[max(4vw,16px)] z-45 pt-[22px] px-7 pb-0 text-ink bg-card border-x border-b border-x-line border-b-line rounded-[0_0_20px_20px] shadow-[0_24px_60px_rgba(40,10,25,0.16)] animate-[siteHeader-dd_0.18s_ease-out] motion-reduce:animate-none max-tab-l:static max-tab-l:pt-0 max-tab-l:px-0 max-tab-l:pb-2 max-tab-l:[border:0] max-tab-l:rounded-none max-tab-l:shadow-none max-tab-l:animate-none";
// "تسوّق لبشرتك" mega menu: the columns, then the promo
const MEGA =
  "absolute top-full inset-s-0 z-45 w-[min(980px,92vw)] grid-cols-[repeat(var(--cols,4),minmax(0,1fr))_1.2fr] gap-5 p-[22px] text-ink bg-card border border-line rounded-[20px] shadow-[0_24px_60px_rgba(40,10,25,0.16)] animate-[siteHeader-dd_0.18s_ease-out] motion-reduce:animate-none max-tab-l:static max-tab-l:w-auto max-tab-l:grid-cols-[1fr_1fr] max-tab-l:pt-1 max-tab-l:px-1 max-tab-l:pb-3 max-tab-l:[border:0] max-tab-l:rounded-none max-tab-l:shadow-none max-tab-l:animate-none";

function NavItems({ items, pathname, open, setOpen, shut, setShut }: NavItemsProps & { pathname: string | null }) {
  // the categories menu ("تسوّق الآن") is always the first thing in the row; the rest keep the Strapi order
  const ordered = items.map((item, i) => ({ item, i })).sort((a, b) => Number(b.item.kind === "categories_mega") - Number(a.item.kind === "categories_mega"));

  return (
    <>
      {ordered.map(({ item, i }) => {
        if (item.kind === "link") {
          const active = pathname !== null && pathname === item.href;
          return (
            <Link
              key={i}
              href={item.href}
              className={`${NL} ${NL_PLAIN} ${item.highlight ? NL_HL : NL_INK} ${NL_BG} ${active ? NL_ON : ""} max-tab-l:group-data-deep/mainnav:hidden`}
              aria-current={active ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        }
        const id = `mega-${i}`;
        const isOpen = open === i;
        const shop = item.kind === "categories_mega";
        // phones / tablets (the drawer, ≤ 900px): "الماركات" is a plain link straight to the brands page, no logo-wall
        // screen (owner 2026-12-08); desktop keeps its menu
        const brands = item.kind === "brands_mega";
        // Its menu shows while open, and on desktop (≥ 901px) also on hover / keyboard focus. A menu just closed
        // (`shut`) stays hidden on desktop until the pointer leaves it. In the drawer only the open one shows (hover
        // and focus never open them there).
        const shutHere = shut === i;
        const panelBlock = shutHere
          ? isOpen
            ? "hidden max-tab-l:block"
            : "hidden"
          : isOpen
            ? "block"
            : "hidden tab-l:group-hover/mm:block tab-l:group-focus-within/mm:block";
        const panelGrid = shutHere
          ? isOpen
            ? "hidden max-tab-l:grid"
            : "hidden"
          : isOpen
            ? "[display:grid]"
            : "hidden tab-l:group-hover/mm:grid tab-l:group-focus-within/mm:grid";
        return (
          <div
            key={i}
            data-mm={i}
            // a menu's screen in the drawer: only its title and content show (the other rows hide), sliding in
            className={`group/mm static flex max-tab-l:block ${
              isOpen ? "max-tab-l:motion-safe:group-data-deep/mainnav:animate-[siteHeader-deepIn_0.22s_ease-out]" : "max-tab-l:group-data-deep/mainnav:hidden"
            }`}
            // touch has no real hover: there the menu reopens only from its button
            onPointerLeave={(e) => e.pointerType === "mouse" && shut === i && setShut(null)}
          >
            <button
              type="button"
              className={`${brands ? NL_DESKTOP : NL} ${MM_ICO} ${
                shop
                  ? `${SHOP} ${isOpen ? SHOP_BG_OPEN : SHOP_BG} [&_.ico]:hidden max-tab-l:[&_.ico]:text-inherit`
                  : `${NL_PLAIN} ${NL_INK} ${isOpen ? NL_BG_OPEN : NL_BG} max-tab-l:[&_.ico]:text-mut`
              } ${isOpen ? MM_OPEN : ""}`}
              aria-expanded={isOpen}
              aria-controls={id}
              onClick={() => {
                setOpen(isOpen ? null : i);
                setShut(isOpen ? i : null);
              }}
            >
              {item.label}
              {/* "تسوّق الآن" shows its arrow only as a drawer row */}
              <Icon name="chev" />
            </button>
            {/* drawer only: the menu's title on its own screen */}
            <p className={`hidden ${isOpen ? DEEP_TITLE : ""}`}>{item.label}</p>
            {item.kind === "skin_mega" ? (
              <div id={id} className={`${MEGA} ${panelGrid}`} style={{ "--cols": item.columns.length } as React.CSSProperties}>
                {item.columns.map((c, k) => (
                  <Column key={k} col={c} />
                ))}
                {item.promo && (
                  <div className="flex flex-col items-start gap-2.5 p-[18px] rounded-[16px] bg-blush max-tab-l:col-span-full">
                    <h3 className="text-[19px]">{item.promo.title}</h3>
                    {item.promo.text && <p className="note m-0">{item.promo.text}</p>}
                    {item.promo.cta && (
                      <Link className="btn sm" href={item.promo.cta.href}>
                        {item.promo.cta.label}
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ) : item.kind === "brands_mega" ? (
              <BrandsWall id={id} className={`${BRANDS_MENU} ${panelBlock}`} brands={item.brands} allHref={item.allHref} total={item.total} />
            ) : (
              <CategoriesMenu id={id} className={`${CATS} ${panelBlock}`} columns={item.columns} />
            )}
            {/* drawer only (≤ 900px): the brands row is this link, last so the desktop menu's markup keeps its order */}
            {brands && (
              <Link
                href={item.allHref}
                className={`${NL} ${NL_PLAIN} ${NL_INK} ${NL_BG} ${pathname === item.allHref ? NL_ON : ""} tab-l:hidden`}
                aria-current={pathname === item.allHref ? "page" : undefined}
              >
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </>
  );
}

function Column({ col }: { col: MenuColumn }) {
  return (
    <div>
      {col.title && <h4 className="mt-0 mx-0 mb-1.5 text-[13px] font-semibold text-mut">{col.title}</h4>}
      {col.links.map((l, j) => (
        <Link key={j} href={l.href} className="block py-[5px] px-0 no-underline text-[15px] hover:text-acc">
          {l.label}
        </Link>
      ))}
    </div>
  );
}
