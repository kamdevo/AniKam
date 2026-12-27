import { useCallback, useEffect, useRef, useState } from "react";
import { jikanAPI } from "@/services/jikan-api";
import {
  adaptJikanToAnimeMedia,
  adaptJikanArrayToAnimeMedia,
  adaptJikanMangaToAnimeMedia,
  adaptJikanMangaArrayToAnimeMedia,
} from "@/services/anime-adapter";
import { getNetworkErrorMessage } from "@/lib/network-utils";
import { genreIds } from "@/lib/genres";
import { uniqueMedia } from "@/lib/media";
import type { AnimeMedia } from "@shared/anime";

export interface UseAnimeDataState {
  data: AnimeMedia[];
  loading: boolean;
  error: string | null;
  hasNextPage: boolean;
  currentPage: number;
}

/* ──────────────────────────── In-memory cache ────────────────────────────
 * Results are kept for a few minutes so going back, switching tabs or
 * re-opening a title paints instantly instead of flashing skeletons (and so
 * a returning poster has a card to morph back into).
 */
const TTL = 10 * 60 * 1000;

interface CachedList {
  data: AnimeMedia[];
  hasNextPage: boolean;
  currentPage: number;
  at: number;
}

const listCache = new Map<string, CachedList>();
const detailCache = new Map<string, { media: AnimeMedia; at: number }>();

function readList(key: string) {
  const hit = listCache.get(key);
  return hit && Date.now() - hit.at < TTL ? hit : undefined;
}

/** Peek at a cached title (used to give the detail screen a head start). */
export function peekCachedMedia(id: string, type: "anime" | "manga" = "anime") {
  const hit = detailCache.get(`${type}:${id}`);
  if (hit && Date.now() - hit.at < TTL) return hit.media;
  for (const list of listCache.values()) {
    const media = list.data.find((m) => m.id === id && m.type === type);
    if (media) return media;
  }
  return undefined;
}

interface PageResult {
  data: AnimeMedia[];
  hasNextPage: boolean;
}

function useCachedList(
  key: string,
  fetchPage: (page: number) => Promise<PageResult>,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const [state, setState] = useState<UseAnimeDataState>(() => {
    const hit = readList(key);
    return hit
      ? { data: hit.data, hasNextPage: hit.hasNextPage, currentPage: hit.currentPage, loading: false, error: null }
      : { data: [], hasNextPage: false, currentPage: 1, loading: enabled, error: null };
  });

  const stateRef = useRef(state);
  stateRef.current = state;
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const keyRef = useRef(key);
  keyRef.current = key;
  const loadedKey = useRef<string | null>(readList(key) ? key : null);
  const requestId = useRef(0);

  const load = useCallback(
    async (page: number, append: boolean) => {
      const id = ++requestId.current;
      const cacheKey = keyRef.current;
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const result = await fetchRef.current(page);
        if (id !== requestId.current) return;
        setState((prev) => {
          const data = uniqueMedia(append ? [...prev.data, ...result.data] : result.data);
          listCache.set(cacheKey, {
            data,
            hasNextPage: result.hasNextPage,
            currentPage: page,
            at: Date.now(),
          });
          return { data, hasNextPage: result.hasNextPage, currentPage: page, loading: false, error: null };
        });
      } catch (error) {
        if (id !== requestId.current) return;
        console.warn("Anime API request failed:", error);
        const err = error instanceof Error ? error : new Error("Failed to fetch data");
        setState((prev) => ({ ...prev, loading: false, error: getNetworkErrorMessage(err) }));
      }
    },
    [],
  );

  useEffect(() => {
    if (!enabled || loadedKey.current === key) return;
    loadedKey.current = key;
    const hit = readList(key);
    if (hit) {
      requestId.current++;
      setState({ data: hit.data, hasNextPage: hit.hasNextPage, currentPage: hit.currentPage, loading: false, error: null });
      return;
    }
    void load(1, false);
  }, [key, enabled, load]);

  const loadMore = useCallback(() => {
    const current = stateRef.current;
    if (current.hasNextPage && !current.loading) void load(current.currentPage + 1, true);
  }, [load]);

  const refresh = useCallback(() => {
    listCache.delete(keyRef.current);
    void load(1, false);
  }, [load]);

  return { ...state, loadMore, refresh };
}

/* ──────────────────────────── Catalog search ──────────────────────────── */

export type CatalogStatus = "airing" | "finished" | "upcoming";
export type AnimeFormat = "tv" | "movie" | "ova" | "ona" | "special";
export type MangaFormat = "manga" | "manhwa" | "manhua" | "novel" | "lightnovel" | "oneshot";

export interface UseAnimeDataOptions {
  query?: string;
  contentType?: "anime" | "manga" | "all";
  /** Format, applied only when it belongs to the requested content type */
  format?: AnimeFormat | MangaFormat;
  status?: CatalogStatus;
  /** Genre names from CATALOG_GENRES */
  genres?: readonly string[];
  orderBy?: "title" | "start_date" | "score" | "popularity" | "members";
  sort?: "desc" | "asc";
  limit?: number;
  autoFetch?: boolean;
}

const ANIME_FORMATS = ["tv", "movie", "ova", "ona", "special"];
const MANGA_FORMATS = ["manga", "manhwa", "manhua", "novel", "lightnovel", "oneshot"];

function animeStatus(status?: CatalogStatus) {
  if (status === "finished") return "complete" as const;
  return status;
}

function mangaStatus(status?: CatalogStatus) {
  if (status === "airing") return "publishing" as const;
  if (status === "finished") return "complete" as const;
  return status;
}

export function useAnimeSearch(options: UseAnimeDataOptions = {}) {
  const {
    query,
    contentType = "all",
    format,
    status,
    genres = [],
    orderBy = "members",
    sort = orderBy === "title" ? "asc" : "desc",
    limit = 24,
    autoFetch = true,
  } = options;

  const key = JSON.stringify({ k: "search", query: query?.trim() || "", contentType, format, status, genres: [...genres].sort(), orderBy, sort, limit });

  const fetchPage = async (page: number): Promise<PageResult> => {
    const q = query?.trim() || undefined;

    const fetchAnime = (size: number) =>
      jikanAPI.searchAnime({
        q,
        type: format && ANIME_FORMATS.includes(format) ? (format as AnimeFormat) : undefined,
        status: animeStatus(status),
        genres: genreIds(genres, "anime"),
        order_by: orderBy,
        sort,
        sfw: true,
        page,
        limit: size,
      });

    const fetchManga = (size: number) =>
      jikanAPI.searchManga({
        q,
        type: format && MANGA_FORMATS.includes(format) ? (format as MangaFormat) : undefined,
        status: mangaStatus(status),
        genres: genreIds(genres, "manga"),
        order_by: orderBy,
        sort,
        sfw: true,
        page,
        limit: size,
      });

    // "All" asks both catalogs for half a page each and interleaves them,
    // so neither medium is buried at the end of the page.
    if (contentType === "all") {
      const half = Math.floor(limit / 2);
      const [anime, manga] = await Promise.allSettled([fetchAnime(half), fetchManga(half)]);
      if (anime.status === "rejected" && manga.status === "rejected") throw anime.reason;
      const animeData = anime.status === "fulfilled" ? adaptJikanArrayToAnimeMedia(anime.value.data) : [];
      const mangaData = manga.status === "fulfilled" ? adaptJikanMangaArrayToAnimeMedia(manga.value.data) : [];
      const mixed: AnimeMedia[] = [];
      for (let i = 0; i < Math.max(animeData.length, mangaData.length); i++) {
        if (animeData[i]) mixed.push(animeData[i]);
        if (mangaData[i]) mixed.push(mangaData[i]);
      }
      return {
        data: mixed,
        hasNextPage:
          (anime.status === "fulfilled" && anime.value.pagination.has_next_page) ||
          (manga.status === "fulfilled" && manga.value.pagination.has_next_page),
      };
    }

    if (contentType === "manga") {
      const response = await fetchManga(limit);
      return { data: adaptJikanMangaArrayToAnimeMedia(response.data), hasNextPage: response.pagination.has_next_page };
    }

    const response = await fetchAnime(limit);
    return { data: adaptJikanArrayToAnimeMedia(response.data), hasNextPage: response.pagination.has_next_page };
  };

  const list = useCachedList(key, fetchPage, { enabled: autoFetch });
  return { ...list, fetchAnime: list.refresh };
}

/* ──────────────────────────── Discover feeds ──────────────────────────── */

export function useTopAnime(
  options: {
    type?: "tv" | "movie" | "ova" | "special" | "ona" | "music";
    filter?: "airing" | "upcoming" | "bypopularity" | "favorite";
    limit?: number;
  } = {},
) {
  const { type, filter, limit = 24 } = options;
  const key = JSON.stringify({ k: "top", type, filter, limit });
  return useCachedList(key, async (page) => {
    const response = await jikanAPI.getTopAnime({ type, filter, sfw: true, page, limit });
    return { data: adaptJikanArrayToAnimeMedia(response.data), hasNextPage: response.pagination.has_next_page };
  });
}

export function useCurrentSeason() {
  return useCachedList("season-now", async (page) => {
    const response = await jikanAPI.getCurrentSeason({ sfw: true, page, limit: 24 });
    return { data: adaptJikanArrayToAnimeMedia(response.data), hasNextPage: response.pagination.has_next_page };
  });
}

/**
 * The year's best: popular titles that premiered this year, ranked by score.
 * Sorting by members first keeps obscure entries with a handful of votes out.
 */
export function useTopOfYear(year: number, count = 4) {
  return useCachedList(`top-year:${year}:${count}`, async () => {
    const response = await jikanAPI.searchAnime({
      start_date: `${year}-01-01`,
      order_by: "members",
      sort: "desc",
      sfw: true,
      limit: 25,
    });
    const data = adaptJikanArrayToAnimeMedia(response.data)
      .filter((m) => m.releaseYear === year && m.rating > 0)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, count);
    return { data, hasNextPage: false };
  });
}

/* ──────────────────────────── Details ──────────────────────────── */

/**
 * Full details for one title. `initial` (handed over by the card that was
 * tapped) is shown immediately while the complete record loads.
 */
export function useAnimeDetails(
  id: string | number,
  type: "anime" | "manga" = "anime",
  initial?: AnimeMedia,
) {
  const key = `${type}:${id}`;
  const cached = detailCache.get(key);
  const fresh = cached && Date.now() - cached.at < TTL ? cached.media : undefined;

  const [anime, setAnime] = useState<AnimeMedia | null>(
    () => fresh ?? (initial && initial.id === String(id) ? initial : null),
  );
  const [loading, setLoading] = useState(!fresh);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const hit = detailCache.get(key);
    if (hit && Date.now() - hit.at < TTL) {
      setAnime(hit.media);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setAnime((current) =>
      current?.id === String(id) ? current : initial?.id === String(id) ? initial : null,
    );

    (async () => {
      try {
        const media =
          type === "manga"
            ? adaptJikanMangaToAnimeMedia(await jikanAPI.getMangaById(Number(id)))
            : adaptJikanToAnimeMedia(await jikanAPI.getAnimeById(Number(id)));
        detailCache.set(key, { media, at: Date.now() });
        if (!cancelled) setAnime(media);
      } catch (err) {
        console.error("Failed to fetch details:", err);
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Failed to fetch details";
          setError(getNetworkErrorMessage(err instanceof Error ? err : new Error(message)));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // `initial` only seeds the first paint; it shouldn't refetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, type, key]);

  return { anime, loading, error };
}

export function useMangaDetails(id: string | number) {
  return useAnimeDetails(id, "manga");
}
