/**
 * Genres offered in the catalog, with their MyAnimeList ids. Anime and manga
 * share ids except where noted (Suspense).
 */
export const CATALOG_GENRES = [
  { name: "Action", anime: 1, manga: 1 },
  { name: "Adventure", anime: 2, manga: 2 },
  { name: "Comedy", anime: 4, manga: 4 },
  { name: "Drama", anime: 8, manga: 8 },
  { name: "Fantasy", anime: 10, manga: 10 },
  { name: "Horror", anime: 14, manga: 14 },
  { name: "Mystery", anime: 7, manga: 7 },
  { name: "Romance", anime: 22, manga: 22 },
  { name: "Sci-Fi", anime: 24, manga: 24 },
  { name: "Slice of Life", anime: 36, manga: 36 },
  { name: "Sports", anime: 30, manga: 30 },
  { name: "Supernatural", anime: 37, manga: 37 },
  { name: "Suspense", anime: 41, manga: 45 },
  { name: "Psychological", anime: 40, manga: 40 },
  { name: "Historical", anime: 13, manga: 13 },
  { name: "Mecha", anime: 18, manga: 18 },
  { name: "Music", anime: 19, manga: 19 },
  { name: "School", anime: 23, manga: 23 },
] as const;

export type CatalogGenre = (typeof CATALOG_GENRES)[number]["name"];

export const GENRE_NAMES = CATALOG_GENRES.map((g) => g.name) as CatalogGenre[];

export function isCatalogGenre(name: string): name is CatalogGenre {
  return (GENRE_NAMES as string[]).includes(name);
}

/** Comma-separated MAL ids for the Jikan `genres` filter */
export function genreIds(names: readonly string[], type: "anime" | "manga") {
  const ids = names
    .map((name) => CATALOG_GENRES.find((g) => g.name === name)?.[type])
    .filter((id): id is NonNullable<typeof id> => id !== undefined);
  return ids.length ? ids.join(",") : undefined;
}
