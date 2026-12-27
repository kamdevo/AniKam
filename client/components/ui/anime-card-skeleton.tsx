import { Skeleton } from "./skeleton";
import { cn } from "@/lib/utils";

/** Same footprint as AnimeCard so nothing shifts when data arrives. */
export function AnimeCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <Skeleton className="aspect-[2/3] w-full rounded-xl" />
      <div className="mt-2.5 space-y-1.5 px-0.5">
        <Skeleton className="h-3.5 w-4/5 rounded" />
        <Skeleton className="h-3 w-1/2 rounded" />
      </div>
    </div>
  );
}

/** Kept for callers that ask for the "trending" variant */
export function TrendingCardSkeleton() {
  return <AnimeCardSkeleton />;
}

export const POSTER_GRID =
  "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7";

export function AnimeCardGridSkeleton({
  count = 24,
  className,
}: {
  count?: number;
  className?: string;
  variant?: "default" | "trending";
}) {
  return (
    <div
      role="status"
      aria-label="Loading titles"
      className={cn(className || POSTER_GRID)}
    >
      {Array.from({ length: count }).map((_, index) => (
        <AnimeCardSkeleton key={index} />
      ))}
    </div>
  );
}
