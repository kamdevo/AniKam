import { useMemo } from "react";
import { WifiOff } from "lucide-react";
import { AnimeCard, RankedAnimeCard } from "@/components/ui/anime-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page-header";
import { Shelf } from "@/components/ui/shelf";
import { HeroCarousel } from "@/components/discover/hero-carousel";
import { TopOfYearBento } from "@/components/discover/top-of-year-bento";
import { useCurrentSeason, useTopAnime } from "@/hooks/use-anime-data";
import { useLibrary } from "@/hooks/use-library";
import { mediaKey } from "@/lib/media";

const HERO_COUNT = 5;

/**
 * Discover. One featured carousel, then shelves ordered from most personal
 * (what you're in the middle of) to most general (all-time charts).
 */
export default function Index() {
  const season = useCurrentSeason();
  const topRated = useTopAnime({ limit: 10 });
  const popular = useTopAnime({ filter: "bypopularity", limit: 24 });
  const library = useLibrary();

  const feeds = [season, topRated, popular];
  const unavailable = feeds.every((feed) => feed.error && !feed.data.length);

  // Most-followed shows of the season make the best first impression
  const featured = useMemo(
    () =>
      [...season.data]
        .filter((m) => m.description && m.rating > 0)
        .sort((a, b) => (a.popularity || Infinity) - (b.popularity || Infinity))
        .slice(0, HERO_COUNT),
    [season.data],
  );

  const continueWatching = useMemo(
    () =>
      library
        .filter(
          (item) =>
            item.userStatus === "watching" || item.userStatus === "reading",
        )
        .sort((a, b) => b.dateUpdated.localeCompare(a.dateUpdated))
        .slice(0, 20),
    [library],
  );

  return (
    <div className="pb-8">
      {unavailable ? (
        <EmptyState
          className="pt-32"
          icon={WifiOff}
          tone="error"
          title="Couldn't Load Discover"
          description={season.error}
          action={
            <Button onClick={() => feeds.forEach((feed) => feed.refresh())}>
              Try Again
            </Button>
          }
        />
      ) : season.error && !featured.length ? (
        <div className="pt-nav" />
      ) : (
        <HeroCarousel
          items={featured}
          loading={season.loading && !season.data.length}
        />
      )}

      <div
        className={
          featured.length
            ? "relative -mt-4 space-y-1 sm:-mt-6"
            : "relative space-y-1"
        }
      >
        {continueWatching.length > 0 && (
          <Shelf title="Continue Watching" href="/library" linkLabel="Library">
            {continueWatching.map((media) => (
              <AnimeCard key={mediaKey(media)} anime={media} />
            ))}
          </Shelf>
        )}

        {(season.loading || season.data.length > 0) && (
          <Shelf
            title="New This Season"
            subtitle="Airing now"
            href="/catalog?status=airing"
            loading={season.loading && !season.data.length}
          >
            {season.data.map((media, i) => (
              <AnimeCard key={media.id} anime={media} priority={i < 6} />
            ))}
          </Shelf>
        )}

        <TopOfYearBento />

        {(topRated.loading || topRated.data.length > 0) && (
          <Shelf
            title="Top 10 All Time"
            subtitle="Highest rated on MyAnimeList"
            href="/catalog?sort=score"
            loading={topRated.loading && !topRated.data.length}
            skeletonCount={6}
            itemClassName="w-[62%] sm:w-[40%] md:w-[30%] lg:w-[23%] xl:w-[19.5%]"
          >
            {topRated.data.slice(0, 10).map((media, i) => (
              <RankedAnimeCard key={media.id} anime={media} rank={i + 1} />
            ))}
          </Shelf>
        )}

        {(popular.loading || popular.data.length > 0) && (
          <Shelf
            title="Most Popular"
            subtitle="The titles everyone is following"
            href="/catalog?sort=popularity"
            loading={popular.loading && !popular.data.length}
          >
            {popular.data.map((media) => (
              <AnimeCard key={media.id} anime={media} />
            ))}
          </Shelf>
        )}
      </div>
    </div>
  );
}
