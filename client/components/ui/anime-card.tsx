import { useRef } from "react";
import { motion } from "framer-motion";
import { ChevronRight, Star } from "lucide-react";
import type { AnimeMedia } from "@shared/anime";
import { TransitionLink } from "@/components/transition-link";
import { useLibraryItem } from "@/hooks/use-library";
import { cn } from "@/lib/utils";
import { spring } from "@/lib/motion";
import {
  libraryStatusLabel,
  mediaHref,
  mediaKey,
  mediaMeta,
  statusDot,
} from "@/lib/media";
import { FadeImage } from "./fade-image";

const MotionLink = motion.create(TransitionLink);

interface AnimeCardProps {
  anime: AnimeMedia;
  /** Kept for API compatibility with existing callers */
  onStatusChange?: (id: string, status: string) => void;
  onToggleFavorite?: (id: string) => void;
  className?: string;
  style?: React.CSSProperties;
  /** Load eagerly (first row above the fold) */
  priority?: boolean;
}

/** Live library state for a card (updates the moment it changes anywhere) */
function useLibraryState(anime: AnimeMedia) {
  const item = useLibraryItem(anime);
  const status = item?.userStatus ?? anime.userStatus;
  const progress = item?.userProgress ?? anime.userProgress ?? 0;
  const total = anime.episodes || anime.chapters || 0;
  return { status, progress, total };
}

const posterVariants = {
  rest: { scale: 1 },
  hover: { scale: 1.035 },
  press: { scale: 0.97 },
};

/**
 * Poster card. The whole card is one link (keyboard and screen-reader
 * friendly); the poster lifts on hover and compresses on pointer-down
 * with a critically damped spring, so it can be re-targeted at any time.
 * Opening it morphs the poster into the detail page (View Transition) and
 * hands the already-known data over so the detail screen paints instantly.
 */
export function AnimeCard({ anime, className, style, priority }: AnimeCardProps) {
  const { status, progress, total } = useLibraryState(anime);
  const posterRef = useRef<HTMLDivElement>(null);
  const meta = mediaMeta(anime);
  const showProgress =
    (status === "watching" || status === "reading") && total > 0 && progress > 0;

  return (
    <MotionLink
      to={mediaHref(anime)}
      state={{ media: anime }}
      vt="detail"
      sharedElement={() => posterRef.current}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap="press"
      className={cn("group block rounded-xl focus-visible:outline-none", className)}
      style={style}
    >
      <motion.div
        ref={posterRef}
        data-vt-poster={mediaKey(anime)}
        variants={posterVariants}
        transition={spring.default}
        className="relative aspect-[2/3] overflow-hidden rounded-xl bg-white/[0.06] shadow-poster transition-shadow duration-300 group-hover:shadow-poster-lift"
      >
        <FadeImage
          src={anime.coverImage}
          alt=""
          loading={priority ? "eager" : "lazy"}
          className="h-full w-full object-cover"
        />

        {/* Light catching the edge + focus ring */}
        <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/[0.08] group-focus-visible:ring-2 group-focus-visible:ring-ring" />

        {anime.rating > 0 && (
          <div className="material-chip absolute right-2 top-2 flex items-center gap-1 rounded-full px-2 py-[3px] text-[0.6875rem] font-semibold text-white">
            <Star className="h-3 w-3 fill-[#ffd60a] text-[#ffd60a]" />
            <span className="tabular">{anime.rating.toFixed(1)}</span>
          </div>
        )}

        {status && (
          <div className="material-chip absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full px-2 py-[3px] text-[0.6875rem] font-medium text-white">
            <span className={cn("h-1.5 w-1.5 rounded-full", statusDot[status])} />
            {libraryStatusLabel(status, anime.type)}
          </div>
        )}

        {showProgress && (
          <div className="absolute inset-x-2 bottom-0 h-[3px] overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${Math.min(100, (progress / total) * 100)}%` }}
            />
          </div>
        )}
      </motion.div>

      <div className="mt-2.5 px-0.5">
        <h3 className="type-subhead line-clamp-1 font-medium text-foreground">
          {anime.title}
        </h3>
        {meta && (
          <p className="type-caption mt-0.5 line-clamp-1 text-foreground-secondary">
            {meta}
          </p>
        )}
      </div>
    </MotionLink>
  );
}

/** Top-chart card: outlined rank numeral tucked against the poster. */
export function RankedAnimeCard({
  anime,
  rank,
  className,
}: {
  anime: AnimeMedia;
  rank: number;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end", className)}>
      <span
        aria-hidden="true"
        className="type-display -mr-3 mb-11 select-none font-bold leading-[0.78] text-transparent [-webkit-text-stroke:2px_hsl(0_0%_100%/0.28)] [font-size:clamp(4.5rem,6vw,6.5rem)] [letter-spacing:-0.06em]"
      >
        {rank}
      </span>
      <AnimeCard anime={anime} className="relative w-full min-w-0" />
    </div>
  );
}

/** Dense row for list layouts, grouped inside a `.surface` container. */
export function AnimeListRow({ anime }: { anime: AnimeMedia }) {
  const thumbRef = useRef<HTMLDivElement>(null);
  const meta = mediaMeta(anime);
  const genres = anime.genres.slice(0, 3).join(", ");

  return (
    <TransitionLink
      to={mediaHref(anime)}
      state={{ media: anime }}
      vt="detail"
      sharedElement={() => thumbRef.current}
      className="group/row pressable flex items-stretch pl-3 transition-colors hover:bg-white/[0.035] focus-visible:bg-white/[0.06] focus-visible:outline-none sm:pl-4"
    >
      <div className="shrink-0 py-3">
        <div
          ref={thumbRef}
          data-vt-poster={mediaKey(anime)}
          className="relative aspect-[2/3] w-14 overflow-hidden rounded-lg bg-white/[0.06] sm:w-16"
        >
          <FadeImage
            src={anime.coverImage}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-inset ring-white/[0.08]" />
        </div>
      </div>

      {/* Separator is inset to the text column, like an iOS list */}
      <div className="ml-3 flex min-w-0 flex-1 items-center gap-3 border-t border-white/[0.06] py-3 pr-3 group-first/row:border-t-0 sm:ml-4 sm:pr-4">
        <div className="min-w-0 flex-1">
          <h3 className="type-callout line-clamp-1 font-semibold text-foreground">
            {anime.title}
          </h3>
          <p className="type-footnote mt-0.5 line-clamp-1 text-foreground-secondary">
            {[meta, genres].filter(Boolean).join(" · ")}
          </p>
          {anime.description && (
            <p className="type-footnote mt-1 line-clamp-2 hidden text-foreground-tertiary sm:block">
              {anime.description}
            </p>
          )}
        </div>
        {anime.rating > 0 && (
          <div className="type-subhead tabular flex shrink-0 items-center gap-1 font-medium text-foreground-secondary">
            <Star className="h-3.5 w-3.5 fill-[#ffd60a] text-[#ffd60a]" />
            {anime.rating.toFixed(1)}
          </div>
        )}
        <ChevronRight className="h-4 w-4 shrink-0 text-foreground-tertiary" />
      </div>
    </TransitionLink>
  );
}
