import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  Minus,
  Play,
  Plus,
  SearchX,
  Star,
  Trash2,
  WifiOff,
} from "lucide-react";
import type { AnimeMedia, UserStatus } from "@shared/anime";
import { TransitionLink } from "@/components/transition-link";
import { Button } from "@/components/ui/button";
import { EmptyState, SectionTitle } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAnimeDetails } from "@/hooks/use-anime-data";
import { useLibraryActions, useLibraryItem } from "@/hooks/use-library";
import { CATALOG_GENRES } from "@/lib/genres";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { LibraryStorage } from "@/lib/library-storage";
import { LIBRARY_STATUSES, libraryStatusLabel, mediaKey, statusDot } from "@/lib/media";
import {
  POSTER_TRANSITION_NAME,
  findVisiblePoster,
  nameForTransition,
  useViewTransitionNavigate,
} from "@/lib/view-transitions";
import { cn } from "@/lib/utils";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

function airingLabel(media: AnimeMedia) {
  if (media.status === "airing") return media.type === "manga" ? "Publishing" : "Airing";
  if (media.status === "upcoming") return "Upcoming";
  if (media.status === "hiatus") return "On Hiatus";
  return "Finished";
}

/**
 * Title details. Arriving from a card, the poster morphs into place and the
 * card's data paints the screen immediately; the full record fills in when
 * it arrives. The in-app Back button reverses the morph onto the card.
 */
export default function AnimeDetails({ type = "anime" }: { type?: "anime" | "manga" }) {
  const { id = "" } = useParams<{ id: string }>();
  const location = useLocation();
  const handoff = (location.state as { media?: AnimeMedia } | null)?.media;
  const { anime, loading, error } = useAnimeDetails(
    id,
    type,
    handoff?.type === type ? handoff : undefined,
  );

  if (!anime) {
    if (loading) return <DetailsSkeleton />;
    const notFound = error?.includes("404") || /not found/i.test(error ?? "");
    return (
      <div className="page pt-nav">
        <EmptyState
          className="pt-24"
          icon={notFound ? SearchX : WifiOff}
          tone={notFound ? "default" : "error"}
          title={notFound ? "Title Not Found" : "Couldn't Load This Title"}
          description={
            notFound
              ? "It may have been removed from MyAnimeList."
              : error ?? "Check your connection and try again."
          }
          action={
            <>
              <Button asChild variant="secondary">
                <TransitionLink to="/catalog" vt="tab">
                  Browse Catalog
                </TransitionLink>
              </Button>
              {!notFound && <Button onClick={() => window.location.reload()}>Try Again</Button>}
            </>
          }
        />
      </div>
    );
  }

  return <DetailsView media={anime} complete={!loading} />;
}

function DetailsView({ media, complete }: { media: AnimeMedia; complete: boolean }) {
  const location = useLocation();
  const navigate = useViewTransitionNavigate();
  const entry = useLibraryItem(media);
  const { add, remove, authModal } = useLibraryActions();
  const posterRef = useRef<HTMLDivElement>(null);
  const isManga = media.type === "manga";
  const total = isManga ? media.chapters : media.episodes;
  const canGoBack = location.key !== "default";

  // The hero poster always carries the shared name; on the way back the
  // matching card (if it's on screen once scroll is restored) takes it over.
  const goBack = () => {
    let clear: (() => void) | undefined;
    const handle = navigate(-1, {
      transition: "back",
      after: () => {
        clear = nameForTransition(findVisiblePoster(mediaKey(media)), POSTER_TRANSITION_NAME);
      },
    });
    handle?.finished.finally(() => clear?.());
  };

  const eyebrow = [
    isManga ? "Manga" : "Anime",
    media.format && media.format.toLowerCase() !== "manga" ? media.format : null,
    media.ageRating && media.ageRating !== "Not Rated" ? media.ageRating : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const metaLine = [
    media.season ?? (media.releaseYear > 0 ? String(media.releaseYear) : null),
    total ? `${total} ${isManga ? "chapters" : total === 1 ? "episode" : "episodes"}` : null,
    !isManga && media.duration ? `${media.duration} min` : null,
    airingLabel(media),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article>
      {/* ───────── Hero ───────── */}
      <section className="on-cover relative isolate overflow-clip pt-nav">
        <div aria-hidden="true" className="cover-backdrop absolute inset-0 -z-10">
          <img src={media.coverImage} alt="" />
        </div>

        <div className="page pb-10 pt-4 sm:pb-14">
          {canGoBack ? (
            <button
              type="button"
              onClick={goBack}
              className="pressable type-body -ml-2 inline-flex h-11 items-center gap-0.5 rounded-full pl-1 pr-3 font-medium text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-6 w-6" />
              Back
            </button>
          ) : (
            <TransitionLink
              to="/catalog"
              vt="tab"
              className="pressable type-body -ml-2 inline-flex h-11 items-center gap-0.5 rounded-full pl-1 pr-3 font-medium text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-6 w-6" />
              Catalog
            </TransitionLink>
          )}

          <div className="mt-4 grid grid-cols-1 gap-7 sm:mt-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-end md:gap-10 lg:gap-12">
            <div
              ref={posterRef}
              data-vt-poster={mediaKey(media)}
              style={{ viewTransitionName: POSTER_TRANSITION_NAME } as React.CSSProperties}
              className="relative aspect-[2/3] w-40 overflow-hidden rounded-[1.125rem] bg-white/[0.06] shadow-hero sm:w-52 md:w-[clamp(13rem,20vw,16.25rem)]"
            >
              <img src={media.coverImage} alt="" className="h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-0 rounded-[1.125rem] ring-1 ring-inset ring-white/10" />
            </div>

            <div className="min-w-0">
              {eyebrow && <p className="type-eyebrow mb-2 text-foreground-secondary">{eyebrow}</p>}
              <h1 className="type-display text-foreground [font-size:clamp(2rem,1.3rem+2.6vw,3.5rem)]">
                {media.title}
              </h1>
              {(media.titleJapanese || (media.titleEnglish && media.titleEnglish !== media.title)) && (
                <p className="type-callout mt-2 text-foreground-secondary">
                  {[media.titleEnglish !== media.title ? media.titleEnglish : null, media.titleJapanese]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              <p className="type-subhead mt-3 text-foreground-secondary">{metaLine}</p>

              <dl className="mt-6 flex flex-wrap items-stretch gap-x-6 gap-y-4">
                <Stat
                  label="Score"
                  value={
                    media.malScore ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Star className="h-5 w-5 fill-[#ffd60a] text-[#ffd60a]" />
                        {media.malScore.toFixed(2)}
                      </span>
                    ) : (
                      "—"
                    )
                  }
                  detail={media.scoredBy ? `${compact.format(media.scoredBy)} ratings` : undefined}
                />
                {media.rank ? <Stat label="Ranked" value={`#${media.rank.toLocaleString()}`} /> : null}
                {media.popularity ? (
                  <Stat label="Popularity" value={`#${media.popularity.toLocaleString()}`} />
                ) : null}
                {media.members ? <Stat label="Members" value={compact.format(media.members)} /> : null}
              </dl>

              <div className="mt-7 flex flex-wrap gap-3">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant={entry ? "tinted" : "contrast"} size="lg">
                      {entry ? (
                        <>
                          <span className={cn("h-2 w-2 rounded-full", statusDot[entry.userStatus])} />
                          {libraryStatusLabel(entry.userStatus, media.type)}
                        </>
                      ) : (
                        <>
                          <Plus />
                          Add to Library
                        </>
                      )}
                      <ChevronDown className="-mr-1 opacity-70" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56">
                    {LIBRARY_STATUSES.map((status) => {
                      const value: UserStatus = isManga && status === "watching" ? "reading" : status;
                      const selected = entry?.userStatus === value;
                      return (
                        <DropdownMenuItem key={status} onSelect={() => add(media, value)}>
                          <span className={cn("h-2 w-2 rounded-full", statusDot[value])} />
                          <span className="flex-1">{libraryStatusLabel(value, media.type)}</span>
                          {selected && <Check className="h-4 w-4 text-primary-light" />}
                        </DropdownMenuItem>
                      );
                    })}
                    {entry && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => remove(media)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove from Library
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>

                {media.trailer && (
                  <Button
                    variant="glass"
                    size="lg"
                    onClick={() => {
                      const section = document.getElementById("trailer");
                      section?.scrollIntoView({
                        behavior: prefersReducedMotion() ? "auto" : "smooth",
                        block: "center",
                      });
                      section?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
                    }}
                  >
                    <Play className="fill-current" />
                    Trailer
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Body ───────── */}
      <div className="page grid grid-cols-1 gap-10 pb-16 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="about">
            <SectionTitle id="about">About</SectionTitle>
            {complete || media.synopsis ? (
              <Synopsis text={media.synopsis} />
            ) : (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full rounded" />
                <Skeleton className="h-4 w-11/12 rounded" />
                <Skeleton className="h-4 w-2/3 rounded" />
              </div>
            )}
          </section>

          {media.trailer && (
            <section aria-labelledby="trailer-title" id="trailer">
              <SectionTitle id="trailer-title">Trailer</SectionTitle>
              <TrailerPlayer youtubeId={media.trailer} title={media.title} />
            </section>
          )}

          {(media.genres.length > 0 || media.tags.length > 0) && (
            <section aria-labelledby="genres">
              <SectionTitle id="genres">Genres & Themes</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {media.genres.map((genre) =>
                  CATALOG_GENRES.some((g) => g.name === genre) ? (
                    <TransitionLink
                      key={genre}
                      to={`/catalog?type=${media.type}&genres=${encodeURIComponent(genre)}`}
                      vt="tab"
                      className="pressable type-subhead inline-flex h-9 items-center rounded-full bg-white/[0.08] px-4 font-medium text-foreground transition-colors hover:bg-white/[0.13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {genre}
                    </TransitionLink>
                  ) : (
                    <span
                      key={genre}
                      className="type-subhead inline-flex h-9 items-center rounded-full bg-white/[0.08] px-4 font-medium text-foreground"
                    >
                      {genre}
                    </span>
                  ),
                )}
                {media.tags
                  .filter((tag) => !media.genres.includes(tag as never) && tag !== media.source && tag !== "Manga")
                  .map((tag) => (
                    <span
                      key={tag}
                      className="type-subhead inline-flex h-9 items-center rounded-full px-4 text-foreground-secondary shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.1)]"
                    >
                      {tag}
                    </span>
                  ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-8">
          {entry && (entry.userStatus === "watching" || entry.userStatus === "reading") ? (
            <ProgressCard media={media} progress={entry.userProgress ?? 0} total={total} />
          ) : null}
          <RatingCard media={media} rating={entry?.userRating} />
          <InformationList media={media} />
        </aside>
      </div>
      {authModal}
    </article>
  );
}

/* ──────────────────────────── Pieces ──────────────────────────── */

function Stat({ label, value, detail }: { label: string; value: ReactNode; detail?: string }) {
  return (
    <div className="min-w-[5.5rem] border-l border-white/10 pl-4 first:border-l-0 first:pl-0">
      <dt className="type-caption font-medium uppercase tracking-[0.06em] text-foreground-tertiary">{label}</dt>
      <dd className="type-title-2 tabular mt-0.5 text-foreground">{value}</dd>
      {detail && <dd className="type-caption text-foreground-tertiary">{detail}</dd>}
    </div>
  );
}

/**
 * Three lines, then "More". Expanding animates the real height (measured,
 * since `height: auto` can't be tweened) and is interruptible.
 */
function Synopsis({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const { contextSafe } = useGSAP({ scope: ref });
  const clean = text.replace(/\s*\[Written by MAL Rewrite\]\s*$/i, "").trim();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    setOverflows(el.scrollHeight > el.clientHeight + 2);
  }, [clean, expanded]);

  const toggle = contextSafe(() => {
    const el = ref.current;
    if (!el) return;
    const from = el.getBoundingClientRect().height;
    const next = !expanded;
    setExpanded(next);
    if (prefersReducedMotion()) return;
    // Measure the destination after React applies the new clamp
    requestAnimationFrame(() => {
      const to = el.scrollHeight;
      const target = next ? to : el.getBoundingClientRect().height;
      gsap.fromTo(
        el,
        { height: from },
        {
          height: target,
          duration: 0.32,
          ease: EASE.out,
          overwrite: "auto",
          clearProps: "height",
        },
      );
    });
  });

  return (
    <div>
      <p
        ref={ref}
        className={cn(
          "type-body max-w-[68ch] overflow-hidden whitespace-pre-line text-foreground-secondary",
          !expanded && "line-clamp-4",
        )}
      >
        {clean}
      </p>
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          className="type-body mt-1 rounded font-semibold text-primary-light hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {expanded ? "Less" : "More"}
        </button>
      )}
    </div>
  );
}

/** Click-to-load facade: no YouTube scripts or cookies until asked for. */
function TrailerPlayer({ youtubeId, title }: { youtubeId: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-video max-w-3xl overflow-hidden rounded-2xl bg-black shadow-float">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
          title={`${title} trailer`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play ${title} trailer`}
          className="group absolute inset-0 focus-visible:outline-none"
        >
          <img
            src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover opacity-80 transition-opacity duration-300 group-hover:opacity-100"
          />
          <span className="material-glass absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white transition-transform duration-200 ease-smooth group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-ring">
            <Play className="ml-1 h-7 w-7 fill-current" />
          </span>
        </button>
      )}
    </div>
  );
}

/** `total` is unknown while a series is still running (One Piece, Berserk…) */
function ProgressCard({ media, progress, total }: { media: AnimeMedia; progress: number; total?: number }) {
  const unit = media.type === "manga" ? "Chapter" : "Episode";
  const set = (value: number) => LibraryStorage.updateProgress(media, Math.max(0, Math.min(total ?? Infinity, value)));
  return (
    <section aria-labelledby="progress" className="surface p-4">
      <div className="flex items-center justify-between">
        <h2 id="progress" className="type-headline text-foreground">
          Your Progress
        </h2>
        <p className="type-footnote tabular text-foreground-secondary">
          {total ? `${Math.round((progress / total) * 100)}%` : "Ongoing"}
        </p>
      </div>
      {total ? (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-success transition-[width] duration-300 ease-smooth"
            style={{ width: `${(progress / total) * 100}%` }}
          />
        </div>
      ) : null}
      <div className="mt-3 flex items-center justify-between">
        <Button
          variant="secondary"
          size="icon"
          aria-label={`Previous ${unit.toLowerCase()}`}
          disabled={progress <= 0}
          onClick={() => set(progress - 1)}
        >
          <Minus />
        </Button>
        <p className="type-callout tabular text-foreground" aria-live="polite">
          {unit} {progress}
          {total ? <span className="text-foreground-tertiary"> of {total}</span> : null}
        </p>
        <Button
          variant="secondary"
          size="icon"
          aria-label={`Mark next ${unit.toLowerCase()} as done`}
          disabled={!!total && progress >= total}
          onClick={() => set(progress + 1)}
        >
          <Plus />
        </Button>
      </div>
    </section>
  );
}

function RatingCard({ media, rating }: { media: AnimeMedia; rating?: number }) {
  const { rate, authModal } = useLibraryActions();
  return (
    <section aria-labelledby="your-rating" className="surface p-4">
      <div className="flex items-baseline justify-between">
        <h2 id="your-rating" className="type-headline text-foreground">
          Your Rating
        </h2>
        <p className="type-footnote text-foreground-secondary">
          {rating ? `${rating} out of 10` : "Not rated"}
        </p>
      </div>
      <div role="radiogroup" aria-labelledby="your-rating" className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => {
          const filled = rating !== undefined && value <= rating;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} out of 10`}
              // Tapping your current rating clears it
              onClick={() => rate(media, rating === value ? undefined : value)}
              style={{ transitionDelay: filled ? `${(value - 1) * 18}ms` : "0ms" }}
              className={cn(
                "pressable type-callout tabular flex h-11 items-center justify-center rounded-xl font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filled
                  ? "bg-primary text-white"
                  : "bg-white/[0.07] text-foreground-secondary hover:bg-white/[0.12] hover:text-foreground",
              )}
            >
              {value}
            </button>
          );
        })}
      </div>
      {authModal}
    </section>
  );
}

function InformationList({ media }: { media: AnimeMedia }) {
  const isManga = media.type === "manga";
  const rows: [string, ReactNode][] = [];
  const push = (label: string, value: ReactNode) => {
    if (value !== undefined && value !== null && value !== "" && value !== 0) rows.push([label, value]);
  };

  push("Format", media.format);
  push(isManga ? "Chapters" : "Episodes", isManga ? media.chapters : media.episodes);
  if (isManga) push("Volumes", media.volumes);
  else push("Duration", media.duration ? `${media.duration} min per ep` : undefined);
  push("Status", airingLabel(media));
  push(isManga ? "Published" : "Aired", media.airedText);
  if (!isManga) push("Season", media.season);
  push(isManga ? "Serialization" : "Studio", media.studio);
  if (isManga) push("Author", media.author);
  push("Source", isManga ? undefined : media.source);
  push("Age Rating", media.ageRating && media.ageRating !== "Not Rated" ? media.ageRating : undefined);
  push("Licensed By", media.platforms.length ? media.platforms.join(", ") : undefined);

  return (
    <section aria-labelledby="information">
      <h2 id="information" className="type-headline mb-2 px-1 text-foreground">
        Information
      </h2>
      <dl className="surface overflow-hidden">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-start justify-between gap-4 border-t border-white/[0.06] px-4 py-3 first:border-t-0"
          >
            <dt className="type-subhead shrink-0 text-foreground-secondary">{label}</dt>
            <dd className="type-subhead text-right text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function DetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading title" className="page pt-nav">
      <Skeleton className="mt-4 h-8 w-20 rounded-full" />
      <div className="mt-6 grid grid-cols-1 gap-7 md:grid-cols-[auto_1fr] md:items-end md:gap-10">
        <Skeleton className="aspect-[2/3] w-40 rounded-[1.125rem] sm:w-52 md:w-[clamp(13rem,20vw,16.25rem)]" />
        <div className="space-y-4">
          <Skeleton className="h-3 w-32 rounded" />
          <Skeleton className="h-12 w-3/4 rounded-xl" />
          <Skeleton className="h-4 w-1/2 rounded" />
          <div className="flex gap-6 pt-2">
            <Skeleton className="h-12 w-20 rounded-lg" />
            <Skeleton className="h-12 w-20 rounded-lg" />
            <Skeleton className="h-12 w-20 rounded-lg" />
          </div>
          <Skeleton className="h-12 w-52 rounded-full" />
        </div>
      </div>
    </div>
  );
}
