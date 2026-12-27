import { useEffect, useRef } from "react";
import { Check, Plus, Star } from "lucide-react";
import type { AnimeMedia } from "@shared/anime";
import { TransitionLink } from "@/components/transition-link";
import { Skeleton } from "@/components/ui/skeleton";
import { useTopOfYear } from "@/hooks/use-anime-data";
import { useLibraryActions, useLibraryItem } from "@/hooks/use-library";
import { EASE, MOTION_QUERIES, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import { libraryStatusLabel, mediaHref } from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * Bento layout. Each tile is either "full" (art fills the tile, copy sits
 * on a bottom scrim) or "wide" (poster beside the copy over a soft-focus
 * wash), chosen per breakpoint so portrait key art is never stretched
 * across a landscape tile.
 *
 *  phone  (1 col)   #1 tall · #2–#4 wide rows
 *  tablet (2 cols)  #1 tall left · #2 #3 stacked right · #4 wide
 *  desktop (4 cols) #1 2×2 · #2 wide · #3 #4 squares
 */
interface TileLayout {
  span: string;
  wide: { base: boolean; sm: boolean; lg: boolean };
  title: string;
  description?: string;
}

const LAYOUT: TileLayout[] = [
  {
    span: "row-span-2 sm:row-span-2 lg:col-span-2 lg:row-span-2",
    wide: { base: false, sm: false, lg: false },
    title: "type-title-1 [font-size:clamp(1.5rem,1.1rem+1.4vw,2.125rem)]",
    description: "line-clamp-3",
  },
  {
    span: "lg:col-span-2",
    wide: { base: true, sm: false, lg: true },
    title: "type-title-3",
    description: "hidden lg:line-clamp-2",
  },
  {
    span: "",
    wide: { base: true, sm: false, lg: false },
    title: "type-title-3",
  },
  {
    span: "sm:col-span-2 lg:col-span-1",
    wide: { base: true, sm: true, lg: false },
    title: "type-title-3",
  },
];

const REVEALED_KEY = "ak:bento-revealed";

/* Class sets per breakpoint, written out in full so Tailwind can see them */
type Breakpointed = Record<"base" | "sm" | "lg", { wide: string; full: string }>;

const ART: Breakpointed = {
  base: { wide: "blur-2xl saturate-150 opacity-60", full: "blur-0 saturate-100 opacity-100" },
  sm: { wide: "sm:blur-2xl sm:saturate-150 sm:opacity-60", full: "sm:blur-0 sm:saturate-100 sm:opacity-100" },
  lg: { wide: "lg:blur-2xl lg:saturate-150 lg:opacity-60", full: "lg:blur-0 lg:saturate-100 lg:opacity-100" },
};
const SCRIM: Breakpointed = {
  base: { wide: "bento-scrim-side", full: "bento-scrim-bottom" },
  sm: { wide: "sm:bento-scrim-side", full: "sm:bento-scrim-bottom" },
  lg: { wide: "lg:bento-scrim-side", full: "lg:bento-scrim-bottom" },
};
const ALIGN: Breakpointed = {
  base: { wide: "items-center", full: "items-end" },
  sm: { wide: "sm:items-center", full: "sm:items-end" },
  lg: { wide: "lg:items-center", full: "lg:items-end" },
};
const THUMB: Breakpointed = {
  base: { wide: "block", full: "hidden" },
  sm: { wide: "sm:block", full: "sm:hidden" },
  lg: { wide: "lg:block", full: "lg:hidden" },
};

function wideClasses(wide: TileLayout["wide"], set: Breakpointed) {
  return (["base", "sm", "lg"] as const)
    .map((bp) => (wide[bp] ? set[bp].wide : set[bp].full))
    .join(" ");
}

function BentoTile({ media, rank, layout }: { media: AnimeMedia; rank: number; layout: TileLayout }) {
  const entry = useLibraryItem(media);
  const { add, authModal } = useLibraryActions();
  const artRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const meta = [media.studio, media.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ");

  return (
    <article
      className={cn(
        "group relative h-full overflow-clip rounded-[1.375rem] bg-background-secondary shadow-float",
        "transition-transform duration-300 ease-smooth [@media(hover:hover)]:hover:-translate-y-[3px] active:scale-[0.985]",
        "has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background",
      )}
    >
      {/* Art: crisp and full-bleed, or a soft wash behind a poster */}
      <div ref={artRef} aria-hidden="true" className="absolute inset-0 overflow-clip">
        <img
          src={media.coverImage}
          alt=""
          loading="lazy"
          className={cn(
            "h-full w-full object-cover object-[50%_22%] transition-transform duration-500 ease-smooth [@media(hover:hover)]:group-hover:scale-[1.04]",
            wideClasses(layout.wide, ART),
          )}
        />
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0",
          wideClasses(layout.wide, SCRIM),
        )}
      />
      <div className="pointer-events-none absolute inset-0 rounded-[1.375rem] ring-1 ring-inset ring-white/[0.08]" />

      <div
        className={cn(
          "relative flex h-full gap-4 p-4 sm:p-5 lg:p-6",
          wideClasses(layout.wide, ALIGN),
        )}
      >
        <div
          ref={thumbRef}
          className={cn(
            "relative aspect-[2/3] h-full max-h-60 shrink-0 overflow-hidden rounded-xl bg-white/[0.06] shadow-poster",
            wideClasses(layout.wide, THUMB),
          )}
        >
          <img src={media.coverImage} alt="" loading="lazy" className="h-full w-full object-cover" />
          <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
        </div>

        <div className="min-w-0 flex-1 pr-1">
          <p className="type-eyebrow mb-1.5 line-clamp-1 text-white/70">
            {[media.releaseYear, media.type === "anime" ? "Anime" : "Manga"].join(" · ")}
          </p>
          <h3 className={cn("line-clamp-2 text-white", layout.title)}>
            <TransitionLink
              to={mediaHref(media)}
              state={{ media }}
              vt="detail"
              sharedElement={() =>
                thumbRef.current?.offsetParent ? thumbRef.current : artRef.current
              }
              className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none"
            >
              {media.title}
            </TransitionLink>
          </h3>
          <p className="type-footnote mt-1.5 flex items-center gap-1.5 text-white/75">
            <Star className="h-3.5 w-3.5 shrink-0 fill-[#ffd60a] text-[#ffd60a]" />
            <span className="tabular font-semibold text-white">{media.rating.toFixed(2)}</span>
            {meta && (
              <>
                <span aria-hidden="true">·</span>
                <span className="line-clamp-1">{meta}</span>
              </>
            )}
          </p>
          {layout.description && media.description && (
            <p className={cn("type-callout mt-2.5 max-w-[34rem] text-white/75", layout.description)}>
              {media.description}
            </p>
          )}
        </div>
      </div>

      <span className="material-chip type-footnote tabular absolute left-3 top-3 z-[5] flex h-7 min-w-7 items-center justify-center rounded-full px-2 font-semibold text-white sm:left-4 sm:top-4">
        <span className="sr-only">Rank </span>#{rank}
      </span>

      <button
        type="button"
        onClick={() => add(media, entry?.userStatus ?? "planning")}
        aria-label={
          entry
            ? `${media.title}: in your library as ${libraryStatusLabel(entry.userStatus, media.type)}`
            : `Add ${media.title} to Library`
        }
        className="material-glass pressable absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:right-4 sm:top-4"
      >
        {entry ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
      </button>
      {authModal}
    </article>
  );
}

const GRID =
  "grid grid-cols-1 auto-rows-[13.5rem] gap-3 sm:grid-cols-2 sm:auto-rows-[16rem] sm:gap-4 lg:grid-cols-4 lg:auto-rows-[18.75rem]";

/**
 * "Top Anime of {year}". Tiles rise in once per session as the section
 * scrolls into view (a rare, occasional moment), never blocking input.
 * Hidden entirely if the API has nothing to show.
 */
export function TopOfYearBento() {
  const now = new Date();
  // Early in the year there isn't enough to rank yet; show last year's best
  const year = now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
  const { data, loading, error } = useTopOfYear(year, 4);
  const root = useRef<HTMLElement>(null);
  const ready = !loading && data.length === 4;

  useGSAP(
    () => {
      if (!ready || sessionStorage.getItem(REVEALED_KEY)) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERIES.full, () => {
        const tiles = gsap.utils.toArray<HTMLElement>("[data-bento-tile]");
        gsap.set(tiles, { opacity: 0, y: 24, scale: 0.98 });
        ScrollTrigger.create({
          trigger: root.current,
          start: "top 82%",
          once: true,
          onEnter: () => {
            sessionStorage.setItem(REVEALED_KEY, "1");
            gsap.to(tiles, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.7,
              ease: EASE.out,
              stagger: { each: 0.07, from: "start" },
              clearProps: "transform,opacity",
            });
          },
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [ready] },
  );

  // Content above (shelves, images) can change height after load; keep the
  // trigger position honest.
  useEffect(() => {
    if (!ready) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ready]);

  if (!loading && (error || data.length < 4)) return null;

  return (
    <section ref={root} aria-labelledby="top-of-year" className="page py-6 sm:py-9">
      <div className="mb-4 sm:mb-5">
        <p className="type-eyebrow mb-1 text-primary-light">Best of the year</p>
        <h2 id="top-of-year" className="type-title-1 text-foreground">
          Top Anime of {year}
        </h2>
        <p className="type-subhead mt-1 text-foreground-secondary">
          This year's most-followed premieres, ranked by MyAnimeList score.
        </p>
      </div>

      <div className={GRID}>
        {ready
          ? data.map((media, i) => (
              <div key={media.id} data-bento-tile className={LAYOUT[i].span}>
                <BentoTile media={media} rank={i + 1} layout={LAYOUT[i]} />
              </div>
            ))
          : LAYOUT.map((layout, i) => (
              <div key={i} aria-hidden="true" className={layout.span}>
                <Skeleton className="h-full w-full rounded-[1.375rem]" />
              </div>
            ))}
      </div>
    </section>
  );
}
