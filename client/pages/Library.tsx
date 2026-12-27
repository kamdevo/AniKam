import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookMarked, Compass, LogIn } from "lucide-react";
import type { UserStatus } from "@shared/anime";
import { AuthModal } from "@/components/auth-modal";
import { TransitionLink } from "@/components/transition-link";
import { AnimeCard } from "@/components/ui/anime-card";
import { POSTER_GRID } from "@/components/ui/anime-card-skeleton";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useAuth } from "@/contexts/auth-context";
import { useLibrary } from "@/hooks/use-library";
import { LibraryStorage, type UserLibraryItem } from "@/lib/library-storage";
import { mediaKey, statusDot } from "@/lib/media";
import { morphCollection } from "@/lib/view-transitions";
import { cn } from "@/lib/utils";

type Tab = "all" | "watching" | "planning" | "completed" | "paused";

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "watching", label: "In Progress" },
  { value: "planning", label: "Planned" },
  { value: "completed", label: "Completed" },
  { value: "paused", label: "On Hold" },
];

function matches(item: UserLibraryItem, tab: Tab) {
  if (tab === "all") return true;
  if (tab === "watching") return item.userStatus === "watching" || item.userStatus === "reading";
  return item.userStatus === tab;
}

const EMPTY_COPY: Record<Tab, { title: string; description: string }> = {
  all: {
    title: "Your Library Is Empty",
    description: "Add titles from Discover or the Catalog to keep track of what you watch and read.",
  },
  watching: { title: "Nothing in Progress", description: "Titles you're watching or reading show up here." },
  planning: { title: "Nothing Planned", description: "Save titles for later and they'll wait for you here." },
  completed: { title: "Nothing Completed Yet", description: "Finished titles and your ratings collect here." },
  paused: { title: "Nothing on Hold", description: "Titles you've paused show up here." },
};

export default function Library() {
  const { isAuthenticated, isLoading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="page pb-16 pt-nav">
        <PageHeader title="Library" />
        {!isLoading && (
          <EmptyState
            icon={BookMarked}
            title="Sign In to Use Your Library"
            description="Track what you're watching and reading, rate titles and pick up where you left off."
            action={
              <>
                <Button onClick={() => setAuthOpen(true)}>
                  <LogIn />
                  Sign In
                </Button>
                <Button asChild variant="secondary">
                  <TransitionLink to="/catalog" vt="tab">
                    Browse Catalog
                  </TransitionLink>
                </Button>
              </>
            }
          />
        )}
        <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} onSuccess={() => setAuthOpen(false)} />
      </div>
    );
  }

  return <LibraryContent />;
}

function LibraryContent() {
  const library = useLibrary();
  const [params, setParams] = useSearchParams();
  const gridRef = useRef<HTMLDivElement>(null);
  const requested = params.get("status") as Tab | null;
  const tab: Tab = TABS.some((t) => t.value === requested) ? (requested as Tab) : "all";

  const stats = useMemo(() => LibraryStorage.getLibraryStats(library), [library]);
  const items = useMemo(
    () =>
      library
        .filter((item) => matches(item, tab))
        .sort((a, b) => b.dateUpdated.localeCompare(a.dateUpdated)),
    [library, tab],
  );

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    // Titles shared by both lists glide to their new slots; the rest fade
    morphCollection(gridRef.current, () =>
      setParams(next === "all" ? {} : { status: next }, { replace: true, preventScrollReset: true }),
    );
  };

  return (
    <div className="page pb-16 pt-nav">
      <PageHeader title="Library" subtitle="Everything you're tracking, in one place." />

      <dl className="grid grid-cols-3 gap-3 sm:max-w-2xl sm:gap-4">
        <StatTile label="Titles" value={stats.total.toLocaleString()} />
        <StatTile
          label={
            <>
              <span className="sm:hidden">Eps & Ch.</span>
              <span className="hidden sm:inline">Episodes & Chapters</span>
            </>
          }
          value={stats.totalEpisodes.toLocaleString()}
        />
        <StatTile
          label="Your Average"
          value={stats.averageRating ? stats.averageRating.toFixed(1) : "—"}
        />
      </dl>

      <div className="no-scrollbar -mx-[var(--gutter)] mt-8 overflow-x-auto px-[var(--gutter)]">
        <SegmentedControl
          aria-label="Filter by status"
          value={tab}
          onValueChange={changeTab}
          options={TABS.map(({ value, label }) => ({
            value,
            label:
              value === "all" ? (
                label
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span className={cn("h-1.5 w-1.5 rounded-full", statusDot[value as UserStatus])} />
                  {label}
                </span>
              ),
            count: library.filter((item) => matches(item, value)).length,
          }))}
        />
      </div>

      <div ref={gridRef} className="mt-6 sm:mt-8">
        {items.length ? (
          <div className={POSTER_GRID}>
            {items.map((item, i) => (
              <AnimeCard key={mediaKey(item)} anime={item} priority={i < 12} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={tab === "all" ? BookMarked : Compass}
            title={EMPTY_COPY[tab].title}
            description={EMPTY_COPY[tab].description}
            action={
              <Button asChild variant={tab === "all" ? "default" : "secondary"}>
                <TransitionLink to={tab === "all" ? "/" : "/catalog"} vt="tab">
                  {tab === "all" ? "Discover Titles" : "Browse Catalog"}
                </TransitionLink>
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}

function StatTile({ label, value }: { label: React.ReactNode; value: string }) {
  return (
    <div className="surface px-4 py-3.5">
      <dt className="type-caption line-clamp-1 font-medium text-foreground-secondary">{label}</dt>
      <dd className="type-title-1 tabular mt-1 text-foreground">{value}</dd>
    </div>
  );
}
