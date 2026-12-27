import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowUpDown,
  Check,
  LayoutGrid,
  List,
  Search,
  SearchX,
  SlidersHorizontal,
  WifiOff,
  X,
} from "lucide-react";
import { AnimeCard, AnimeListRow } from "@/components/ui/anime-card";
import {
  AnimeCardGridSkeleton,
  POSTER_GRID,
} from "@/components/ui/anime-card-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useAnimeSearch,
  type AnimeFormat,
  type CatalogStatus,
  type MangaFormat,
} from "@/hooks/use-anime-data";
import { GENRE_NAMES, isCatalogGenre } from "@/lib/genres";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { morphCollection } from "@/lib/view-transitions";
import { cn } from "@/lib/utils";

/* ──────────────────────────── URL state ────────────────────────────
 * Everything that shapes the results lives in the URL, so Back restores
 * it, links can be shared, and Discover can deep-link into a filter.
 */
type ContentType = "all" | "anime" | "manga";
type SortKey = "popularity" | "score" | "newest" | "title";
type ViewMode = "grid" | "list";

const SORTS: Record<
  SortKey,
  { label: string; orderBy: "members" | "score" | "start_date" | "title" }
> = {
  popularity: { label: "Most Popular", orderBy: "members" },
  score: { label: "Highest Rated", orderBy: "score" },
  newest: { label: "Newest", orderBy: "start_date" },
  title: { label: "Title A–Z", orderBy: "title" },
};

const ANIME_FORMATS: { value: AnimeFormat; label: string }[] = [
  { value: "tv", label: "TV" },
  { value: "movie", label: "Movie" },
  { value: "ova", label: "OVA" },
  { value: "ona", label: "ONA" },
];
const MANGA_FORMATS: { value: MangaFormat; label: string }[] = [
  { value: "manga", label: "Manga" },
  { value: "manhwa", label: "Manhwa" },
  { value: "lightnovel", label: "Novel" },
  { value: "oneshot", label: "One-shot" },
];

const VIEW_KEY = "ak:catalog-view";

function readParams(params: URLSearchParams) {
  const type = params.get("type");
  const sort = params.get("sort");
  const status = params.get("status");
  const format = params.get("format") ?? undefined;
  const contentType: ContentType =
    type === "anime" || type === "manga" ? type : "all";
  const formats: string[] =
    contentType === "anime"
      ? ANIME_FORMATS.map((f) => f.value)
      : contentType === "manga"
        ? MANGA_FORMATS.map((f) => f.value)
        : [];
  return {
    q: params.get("q") ?? "",
    contentType,
    sort: (sort && sort in SORTS ? sort : "popularity") as SortKey,
    status: (status === "airing" ||
    status === "finished" ||
    status === "upcoming"
      ? status
      : undefined) as CatalogStatus | undefined,
    format:
      format && formats.includes(format)
        ? (format as AnimeFormat | MangaFormat)
        : undefined,
    genres: (params.get("genres") ?? "").split(",").filter(isCatalogGenre),
  };
}

/* ──────────────────────────── Page ──────────────────────────── */

export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const filters = readParams(params);
  const searchRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState(filters.q);
  const [view, setView] = useState<ViewMode>(() =>
    localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid",
  );

  const update = (
    changes: Record<string, string | undefined>,
    replace = false,
  ) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace, preventScrollReset: true });
  };

  // Debounce typing into the URL; keep the field in sync when the URL
  // changes from elsewhere (header search, Back).
  useEffect(() => {
    if (query.trim() === filters.q) return;
    const timer = window.setTimeout(
      () => update({ q: query.trim() || undefined }, true),
      350,
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    setQuery((current) => (current.trim() === filters.q ? current : filters.q));
  }, [filters.q]);

  // Arriving from the mobile search button: focus the field right away
  useEffect(() => {
    if ((location.state as { focusSearch?: boolean } | null)?.focusSearch) {
      searchRef.current?.focus();
    }
  }, [location.state]);

  const sort = SORTS[filters.sort];
  const results = useAnimeSearch({
    query: filters.q || undefined,
    contentType: filters.contentType,
    format: filters.format,
    status: filters.status,
    genres: filters.genres,
    orderBy: sort.orderBy,
    limit: 24,
  });

  const activeFilterCount =
    (filters.format ? 1 : 0) + (filters.status ? 1 : 0) + filters.genres.length;

  const clearFilters = () =>
    update({ format: undefined, status: undefined, genres: undefined });

  const changeView = (next: ViewMode) => {
    if (next === view) return;
    localStorage.setItem(VIEW_KEY, next);
    // The same titles glide between layouts instead of being re-dealt
    morphCollection(resultsRef.current, () => setView(next));
  };

  /* ───── Staggered entrance for pages added by "Load More" only ───── */
  const appendFrom = useRef<number | null>(null);
  useEffect(() => {
    appendFrom.current = null;
  }, [params]);

  const loadMore = () => {
    appendFrom.current = results.data.length;
    results.loadMore();
  };

  useGSAP(
    () => {
      const from = appendFrom.current;
      if (from === null || results.data.length <= from) return;
      appendFrom.current = null;
      if (prefersReducedMotion()) return;
      const items = gsap.utils
        .toArray<HTMLElement>("[data-result-index]")
        .filter((el) => Number(el.dataset.resultIndex) >= from);
      gsap.fromTo(
        items,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          ease: EASE.out,
          stagger: { each: 0.035, from: "start" },
          clearProps: "transform,opacity",
        },
      );
    },
    { scope: resultsRef, dependencies: [results.data.length] },
  );

  const initialLoading = results.loading && results.data.length === 0;
  const refreshing =
    results.loading && results.data.length > 0 && appendFrom.current === null;
  const filterChips = useMemo(() => {
    const chips: { key: string; label: string; remove: () => void }[] = [];
    if (filters.format) {
      const label = [...ANIME_FORMATS, ...MANGA_FORMATS].find(
        (f) => f.value === filters.format,
      )?.label;
      chips.push({
        key: "format",
        label: label ?? filters.format,
        remove: () => update({ format: undefined }),
      });
    }
    if (filters.status) {
      chips.push({
        key: "status",
        label: statusLabel(filters.status, filters.contentType),
        remove: () => update({ status: undefined }),
      });
    }
    for (const genre of filters.genres) {
      chips.push({
        key: genre,
        label: genre,
        remove: () =>
          update({
            genres:
              filters.genres.filter((g) => g !== genre).join(",") || undefined,
          }),
      });
    }
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return (
    <div className="page pb-16 pt-nav">
      <PageHeader
        title="Catalog"
        subtitle="Search and browse every anime and manga on MyAnimeList."
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: query.trim() || undefined }, true);
            searchRef.current?.blur();
          }}
          className="relative min-w-0 flex-1"
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-tertiary" />
          <Input
            ref={searchRef}
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Titles, studios, authors…"
            aria-label="Search the catalog"
            className="rounded-full pl-10 pr-11 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                update({ q: undefined }, true);
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground-tertiary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white/25">
                <X className="h-3 w-3 text-background" strokeWidth={3} />
              </span>
            </button>
          )}
        </form>

        <div className="no-scrollbar -mx-[var(--gutter)] flex items-center gap-2 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:overflow-visible lg:px-0">
          <SegmentedControl
            aria-label="Content type"
            value={filters.contentType}
            onValueChange={(type) =>
              update({
                type: type === "all" ? undefined : type,
                format: undefined,
              })
            }
            options={[
              { value: "all", label: "All" },
              { value: "anime", label: "Anime" },
              { value: "manga", label: "Manga" },
            ]}
          />

          <FiltersPopover
            filters={filters}
            count={activeFilterCount}
            onChange={update}
            onReset={clearFilters}
          />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="sm"
                className="h-[38px] shrink-0 px-3.5"
              >
                <ArrowUpDown />
                {sort.label}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Sort By</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={filters.sort}
                onValueChange={(value) =>
                  update({ sort: value === "popularity" ? undefined : value })
                }
              >
                {(Object.keys(SORTS) as SortKey[]).map((key) => (
                  <DropdownMenuRadioItem key={key} value={key}>
                    {SORTS[key].label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <SegmentedControl
            aria-label="Layout"
            className="ml-auto shrink-0"
            value={view}
            onValueChange={changeView}
            options={[
              {
                value: "grid",
                label: null,
                icon: LayoutGrid,
                ariaLabel: "Grid",
              },
              { value: "list", label: null, icon: List, ariaLabel: "List" },
            ]}
          />
        </div>
      </div>

      {/* Active filters */}
      {filterChips.length > 0 && (
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          aria-label="Active filters"
        >
          {filterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.remove}
              aria-label={`Remove filter ${chip.label}`}
              className="pressable type-footnote inline-flex h-8 items-center gap-1.5 rounded-full bg-primary/[0.16] pl-3 pr-2 font-medium text-primary-light transition-colors hover:bg-primary/[0.24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {chip.label}
              <X className="h-3.5 w-3.5" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="type-footnote ml-1 rounded-md px-1 font-medium text-foreground-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Results */}
      <div
        className="mt-6 sm:mt-8"
        aria-live="polite"
        aria-busy={results.loading}
      >
        {initialLoading ? (
          view === "grid" ? (
            <AnimeCardGridSkeleton count={18} />
          ) : (
            <ListSkeleton />
          )
        ) : results.error && results.data.length === 0 ? (
          <EmptyState
            icon={WifiOff}
            tone="error"
            title="Couldn't Load the Catalog"
            description={results.error}
            action={<Button onClick={results.refresh}>Try Again</Button>}
          />
        ) : results.data.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No Results"
            description={
              filters.q
                ? `Nothing matches “${filters.q}”${activeFilterCount ? " with these filters" : ""}.`
                : "No titles match these filters."
            }
            action={
              activeFilterCount > 0 ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div
            ref={resultsRef}
            className={cn(
              "transition-opacity duration-200",
              refreshing && "pointer-events-none opacity-50",
            )}
          >
            {view === "grid" ? (
              <div className={POSTER_GRID}>
                {results.data.map((media, i) => (
                  <div key={`${media.type}-${media.id}`} data-result-index={i}>
                    <AnimeCard anime={media} priority={i < 12} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="surface overflow-hidden">
                {results.data.map((media, i) => (
                  <div key={`${media.type}-${media.id}`} data-result-index={i}>
                    <AnimeListRow anime={media} />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-10 flex justify-center">
              {results.hasNextPage ? (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={loadMore}
                  disabled={results.loading}
                  className="min-w-44"
                >
                  {results.loading ? "Loading…" : "Load More"}
                </Button>
              ) : (
                <p className="type-footnote text-foreground-tertiary">
                  {results.data.length} titles · You've reached the end
                </p>
              )}
            </div>
            {results.error && (
              <p
                role="alert"
                className="type-footnote mt-3 text-center text-destructive"
              >
                {results.error}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function statusLabel(status: CatalogStatus, type: ContentType) {
  if (status === "airing") return type === "manga" ? "Publishing" : "Airing";
  if (status === "finished") return "Finished";
  return "Upcoming";
}

/* ──────────────────────────── Filters ──────────────────────────── */

function FiltersPopover({
  filters,
  count,
  onChange,
  onReset,
}: {
  filters: ReturnType<typeof readParams>;
  count: number;
  onChange: (changes: Record<string, string | undefined>) => void;
  onReset: () => void;
}) {
  const formats =
    filters.contentType === "anime"
      ? ANIME_FORMATS
      : filters.contentType === "manga"
        ? MANGA_FORMATS
        : null;

  const toggleGenre = (genre: string) => {
    const next = filters.genres.includes(genre as never)
      ? filters.genres.filter((g) => g !== genre)
      : [...filters.genres, genre];
    onChange({ genres: next.join(",") || undefined });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={count ? "tinted" : "secondary"}
          size="sm"
          className="h-[38px] shrink-0 px-3.5"
          aria-label={count ? `Filters, ${count} active` : "Filters"}
        >
          <SlidersHorizontal />
          Filters
          {count > 0 && (
            <span className="tabular -mr-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.6875rem] font-semibold text-white">
              {count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(23rem,calc(100vw-2rem))] p-0"
      >
        <div className="max-h-[min(34rem,70svh)] space-y-5 overflow-y-auto p-4">
          {formats && (
            <FilterGroup label="Format">
              <SegmentedControl
                aria-label="Format"
                size="sm"
                fill
                value={filters.format ?? "any"}
                onValueChange={(value) =>
                  onChange({ format: value === "any" ? undefined : value })
                }
                options={[{ value: "any", label: "Any" }, ...formats]}
              />
            </FilterGroup>
          )}

          <FilterGroup label="Status">
            <SegmentedControl
              aria-label="Status"
              size="sm"
              fill
              value={filters.status ?? "any"}
              onValueChange={(value) =>
                onChange({ status: value === "any" ? undefined : value })
              }
              options={[
                { value: "any", label: "Any" },
                {
                  value: "airing",
                  label:
                    filters.contentType === "manga" ? "Publishing" : "Airing",
                },
                { value: "finished", label: "Finished" },
                { value: "upcoming", label: "Upcoming" },
              ]}
            />
          </FilterGroup>

          <FilterGroup label="Genres">
            <div className="flex flex-wrap gap-1.5">
              {GENRE_NAMES.map((genre) => {
                const selected = filters.genres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGenre(genre)}
                    className={cn(
                      "pressable type-footnote inline-flex h-8 items-center gap-1 rounded-full px-3 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "bg-primary text-white"
                        : "bg-white/[0.07] text-foreground-secondary hover:bg-white/[0.11] hover:text-foreground",
                    )}
                  >
                    {selected && <Check className="-ml-0.5 h-3.5 w-3.5" />}
                    {genre}
                  </button>
                );
              })}
            </div>
          </FilterGroup>
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3">
          <Button variant="ghost" size="sm" onClick={onReset} disabled={!count}>
            Reset
          </Button>
          <p className="type-footnote text-foreground-tertiary">
            {count ? `${count} active` : "No filters"}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="type-footnote mb-2 font-semibold uppercase tracking-[0.04em] text-foreground-tertiary">
        {label}
      </legend>
      {children}
    </fieldset>
  );
}

function ListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading titles"
      className="surface overflow-hidden"
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <Skeleton className="aspect-[2/3] w-14 shrink-0 rounded-lg sm:w-16" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2 rounded" />
            <Skeleton className="h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
