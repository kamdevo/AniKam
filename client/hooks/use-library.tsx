import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { AnimeMedia, UserStatus } from "@shared/anime";
import { LibraryStorage, type UserLibraryItem } from "@/lib/library-storage";
import { libraryStatusLabel, type MediaRef } from "@/lib/media";
import { useAuth } from "@/contexts/auth-context";
import { AuthModal } from "@/components/auth-modal";

/** The whole library, re-rendering whenever it changes (in any tab). */
export function useLibrary(): UserLibraryItem[] {
  return useSyncExternalStore(LibraryStorage.subscribe, LibraryStorage.getSnapshot);
}

/** One title's library entry, or null. */
export function useLibraryItem(media: MediaRef) {
  useLibrary();
  return LibraryStorage.getLibraryItem(media);
}

/**
 * Library actions with the feedback people expect: a confirmation toast,
 * Undo for anything destructive, and a sign-in sheet when needed (the
 * pending action runs as soon as sign-in succeeds).
 */
export function useLibraryActions() {
  const { isAuthenticated } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  const guard = useCallback(
    (action: () => void) => {
      if (isAuthenticated) {
        action();
        return;
      }
      pending.current = action;
      setAuthOpen(true);
    },
    [isAuthenticated],
  );

  const add = useCallback(
    (media: AnimeMedia, status: UserStatus = "planning") =>
      guard(() => {
        const previous = LibraryStorage.getLibraryItem(media);
        LibraryStorage.addToLibrary(media, status);
        const label = libraryStatusLabel(status, media.type);
        toast.success(previous ? `Moved to ${label}` : `Added to ${label}`, {
          description: media.title,
          action: {
            label: "Undo",
            onClick: () =>
              previous
                ? LibraryStorage.restoreItem(previous)
                : LibraryStorage.removeFromLibrary(media),
          },
        });
      }),
    [guard],
  );

  const remove = useCallback((media: AnimeMedia) => {
    const previous = LibraryStorage.getLibraryItem(media);
    if (!previous) return;
    LibraryStorage.removeFromLibrary(media);
    toast("Removed from Library", {
      description: media.title,
      action: { label: "Undo", onClick: () => LibraryStorage.restoreItem(previous) },
    });
  }, []);

  /** Rating something you haven't tracked yet files it under Completed. */
  const rate = useCallback(
    (media: AnimeMedia, rating: number | undefined) =>
      guard(() => {
        if (!LibraryStorage.getLibraryItem(media)) {
          LibraryStorage.addToLibrary(media, "completed");
          toast.success(`Rated ${rating}/10 and added to Completed`, {
            description: media.title,
            action: {
              label: "Undo",
              onClick: () => LibraryStorage.removeFromLibrary(media),
            },
          });
        }
        LibraryStorage.updateRating(media, rating);
      }),
    [guard],
  );

  const authModal = (
    <AuthModal
      isOpen={authOpen}
      onClose={() => {
        pending.current = null;
        setAuthOpen(false);
      }}
      onSuccess={() => {
        setAuthOpen(false);
        const action = pending.current;
        pending.current = null;
        action?.();
      }}
    />
  );

  return { add, remove, rate, guard, authModal };
}
