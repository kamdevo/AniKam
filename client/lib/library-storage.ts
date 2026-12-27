import { AnimeMedia, UserStatus } from '@shared/anime';
import { mediaKey, type MediaRef } from '@/lib/media';

export interface UserLibraryItem extends AnimeMedia {
  userStatus: UserStatus;
  userProgress?: number;
  userRating?: number;
  dateAdded: string;
  dateUpdated: string;
}

const LIBRARY_STORAGE_KEY = 'anishelf-library';
const CHANGE_EVENT = 'anikam:library-change';

const isSame = (a: MediaRef) => (b: MediaRef) => mediaKey(a) === mediaKey(b);

/** Parsed library, shared by every subscriber until the next write. */
let snapshot: UserLibraryItem[] | null = null;

export class LibraryStorage {
  static getLibrary(): UserLibraryItem[] {
    try {
      const data = localStorage.getItem(LIBRARY_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load library from localStorage:', error);
      return [];
    }
  }

  static saveLibrary(library: UserLibraryItem[]): void {
    try {
      localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(library));
    } catch (error) {
      console.error('Failed to save library to localStorage:', error);
    }
    snapshot = null;
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  /** useSyncExternalStore: subscribe to changes from this tab and others */
  static subscribe(onChange: () => void): () => void {
    const handle = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== LIBRARY_STORAGE_KEY) return;
      snapshot = null;
      onChange();
    };
    window.addEventListener(CHANGE_EVENT, handle);
    window.addEventListener('storage', handle);
    return () => {
      window.removeEventListener(CHANGE_EVENT, handle);
      window.removeEventListener('storage', handle);
    };
  }

  /** useSyncExternalStore: stable snapshot between writes */
  static getSnapshot(): UserLibraryItem[] {
    if (!snapshot) snapshot = LibraryStorage.getLibrary();
    return snapshot;
  }

  static addToLibrary(anime: AnimeMedia, status: UserStatus): UserLibraryItem {
    const library = this.getLibrary();
    const now = new Date().toISOString();

    const existingIndex = library.findIndex(isSame(anime));
    const existing = existingIndex >= 0 ? library[existingIndex] : undefined;

    const libraryItem: UserLibraryItem = {
      ...anime,
      userStatus: status,
      userProgress: existing?.userProgress ?? 0,
      userRating: existing?.userRating,
      dateAdded: existing?.dateAdded ?? now,
      dateUpdated: now
    };

    if (existingIndex >= 0) {
      library[existingIndex] = libraryItem;
    } else {
      library.push(libraryItem);
    }

    this.saveLibrary(library);
    return libraryItem;
  }

  /** Put back an item exactly as it was (used by Undo) */
  static restoreItem(item: UserLibraryItem): void {
    const library = this.getLibrary().filter(existing => !isSame(item)(existing));
    library.push(item);
    this.saveLibrary(library);
  }

  static updateStatus(media: MediaRef, status: UserStatus): void {
    const library = this.getLibrary();
    const itemIndex = library.findIndex(isSame(media));

    if (itemIndex >= 0) {
      library[itemIndex].userStatus = status;
      library[itemIndex].dateUpdated = new Date().toISOString();

      // Reset progress if moving to planning
      if (status === 'planning') {
        library[itemIndex].userProgress = 0;
      }

      // Set progress to max if marking as completed
      if (status === 'completed') {
        library[itemIndex].userProgress = library[itemIndex].episodes || library[itemIndex].chapters || 0;
      }

      this.saveLibrary(library);
    }
  }

  static updateProgress(media: MediaRef, progress: number): void {
    const library = this.getLibrary();
    const itemIndex = library.findIndex(isSame(media));

    if (itemIndex >= 0) {
      library[itemIndex].userProgress = progress;
      library[itemIndex].dateUpdated = new Date().toISOString();

      // Auto-update status based on progress
      const maxProgress = library[itemIndex].episodes || library[itemIndex].chapters || 0;
      if (maxProgress > 0 && progress >= maxProgress) {
        library[itemIndex].userStatus = 'completed';
      } else if (progress > 0 && library[itemIndex].userStatus === 'planning') {
        library[itemIndex].userStatus = 'watching';
      }

      this.saveLibrary(library);
    }
  }

  static updateRating(media: MediaRef, rating: number | undefined): void {
    const library = this.getLibrary();
    const itemIndex = library.findIndex(isSame(media));

    if (itemIndex >= 0) {
      library[itemIndex].userRating = rating;
      library[itemIndex].dateUpdated = new Date().toISOString();
      this.saveLibrary(library);
    }
  }

  static removeFromLibrary(media: MediaRef): void {
    const library = this.getLibrary();
    const filteredLibrary = library.filter(item => !isSame(media)(item));
    this.saveLibrary(filteredLibrary);
  }

  static isInLibrary(media: MediaRef): boolean {
    return this.getSnapshot().some(isSame(media));
  }

  static getLibraryItem(media: MediaRef): UserLibraryItem | null {
    return this.getSnapshot().find(isSame(media)) || null;
  }

  static getLibraryStats(library: UserLibraryItem[] = this.getSnapshot()) {
    const rated = library.filter(item => item.userRating);

    return {
      total: library.length,
      watching: library.filter(item => item.userStatus === 'watching' || item.userStatus === 'reading').length,
      completed: library.filter(item => item.userStatus === 'completed').length,
      paused: library.filter(item => item.userStatus === 'paused').length,
      planning: library.filter(item => item.userStatus === 'planning').length,
      totalEpisodes: library.reduce((sum, item) => sum + (item.userProgress || 0), 0),
      averageRating: rated.length
        ? rated.reduce((sum, item) => sum + (item.userRating || 0), 0) / rated.length
        : 0
    };
  }
}
