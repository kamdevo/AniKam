import type { AnimeMedia, UserStatus } from "@shared/anime";

/** What identifies a title. MyAnimeList numbers anime and manga separately, so
 * the id alone is ambiguous: 21 is One Piece (anime) and Death Note (manga). */
export type MediaRef = Pick<AnimeMedia, "id" | "type">;

/** Unique across anime and manga, and safe as a CSS identifier */
export function mediaKey({ id, type }: MediaRef) {
  return `${type === "manga" ? "manga" : "anime"}-${id}`;
}

export function mediaHref(media: Pick<AnimeMedia, "id" | "type">) {
  return media.type === "manga" ? `/manga/${media.id}` : `/anime/${media.id}`;
}

/** "2023 · 28 eps" / "2019 · 120 ch" */
export function mediaMeta(media: AnimeMedia) {
  const parts: string[] = [];
  if (media.releaseYear && media.releaseYear > 0) parts.push(String(media.releaseYear));
  if (media.type === "manga") {
    parts.push(media.chapters ? `${media.chapters} ch` : "Manga");
  } else if (media.episodes) {
    parts.push(`${media.episodes} ${media.episodes === 1 ? "ep" : "eps"}`);
  }
  return parts.join(" · ");
}

export function formatStatus(status?: string) {
  if (!status) return "";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/** Library status label, worded for the medium (watch vs. read). */
export function libraryStatusLabel(status: UserStatus, type: AnimeMedia["type"] = "anime") {
  const reading = type === "manga";
  switch (status) {
    case "watching":
    case "reading":
      return reading ? "Reading" : "Watching";
    case "completed":
      return "Completed";
    case "paused":
      return "On Hold";
    case "planning":
      return reading ? "Plan to Read" : "Plan to Watch";
    default:
      return "In Library";
  }
}

/** Solid dot color per status, matching the system colors */
export const statusDot: Record<UserStatus, string> = {
  watching: "bg-success",
  reading: "bg-success",
  completed: "bg-primary-light",
  paused: "bg-warning",
  planning: "bg-secondary",
};

export const LIBRARY_STATUSES: UserStatus[] = [
  "watching",
  "planning",
  "completed",
  "paused",
];

/** Remove duplicate titles the API sometimes returns across pages */
export function uniqueMedia<T extends MediaRef>(items: T[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = mediaKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
