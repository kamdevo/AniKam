import { useCallback, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import {
  useLocation,
  useNavigate,
  type NavigateOptions,
  type To,
} from "react-router-dom";

/**
 * Same-document View Transitions for the SPA.
 *
 * The kind is written to <html data-vt="…"> for the duration of the
 * transition so global.css can give each kind its own choreography:
 * - tab:    switching top-level sections (near-imperceptible cross-fade)
 * - detail: opening a title (poster morphs into the detail hero)
 * - back:   returning from a title (poster morphs back into its card)
 * - layout: rearranging the same items (grid ⇄ list, filters)
 * - swap:   anything else (short cross-fade)
 *
 * Browsers without the API simply update instantly.
 */
export type TransitionKind = "tab" | "detail" | "back" | "layout" | "swap";

interface ViewTransitionHandle {
  finished: Promise<void>;
  ready: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition(): void;
}

type DocumentWithViewTransitions = Document & {
  startViewTransition?: (
    update: () => Promise<void> | void,
  ) => ViewTransitionHandle;
};

export const POSTER_TRANSITION_NAME = "media-poster";

export function supportsViewTransitions() {
  return (
    typeof document !== "undefined" &&
    typeof (document as DocumentWithViewTransitions).startViewTransition ===
      "function"
  );
}

let sequence = 0;

/**
 * Run `update` inside a view transition. `update` may be async: the browser
 * keeps showing the old snapshot until it resolves, then animates to the new
 * DOM. Returns null when the API isn't available (the update still runs).
 */
export function startViewTransition(
  update: () => Promise<void> | void,
  kind: TransitionKind = "swap",
): ViewTransitionHandle | null {
  const doc = document as DocumentWithViewTransitions;
  if (!doc.startViewTransition) {
    void update();
    return null;
  }

  const token = ++sequence;
  const root = document.documentElement;
  root.dataset.vt = kind;

  const transition = doc.startViewTransition(async () => {
    await update();
  });

  const cleanup = () => {
    if (token === sequence) delete root.dataset.vt;
  };
  transition.finished.then(cleanup, cleanup);
  // A skipped or interrupted transition rejects `ready`; that's expected.
  transition.ready.catch(() => {});
  return transition;
}

/** Synchronous React state change wrapped in a view transition. */
export function transitionState(update: () => void, kind: TransitionKind = "swap") {
  return startViewTransition(() => flushSync(update), kind);
}

/* ─────────────────────────── Route commits ─────────────────────────── */

let resolveCommit: (() => void) | null = null;

function nextRouteCommit(timeout = 700) {
  return new Promise<void>((resolve) => {
    resolveCommit = resolve;
    // Never hold the old snapshot on screen for long if something goes wrong
    window.setTimeout(resolve, timeout);
  });
}

/**
 * Mount once inside the router: tells a pending transition that the new
 * route has been committed to the DOM (needed for history.back(), which
 * updates asynchronously).
 */
export function RouteCommitSignal() {
  const location = useLocation();
  useLayoutEffect(() => {
    resolveCommit?.();
    resolveCommit = null;
  }, [location.key]);
  return null;
}

/* ─────────────────────────── Shared elements ─────────────────────────── */

function inViewport(el: Element) {
  const rect = el.getBoundingClientRect();
  return (
    rect.bottom > 0 &&
    rect.top < window.innerHeight &&
    rect.right > 0 &&
    rect.left < window.innerWidth &&
    rect.width > 0
  );
}

/** Give one element a transition name and clear it once the transition ends. */
export function nameForTransition(
  el: HTMLElement | null | undefined,
  name: string,
  transition?: ViewTransitionHandle | null,
) {
  if (!el) return;
  // A name must be unique on the page; take it from anything still holding
  // it (e.g. a transition that was interrupted before it could clean up)
  document.querySelectorAll<HTMLElement>('[style*="view-transition-name"]').forEach((other) => {
    if (other !== el && other.style.getPropertyValue("view-transition-name") === name) {
      other.style.removeProperty("view-transition-name");
    }
  });
  el.style.setProperty("view-transition-name", name);
  const clear = () => el.style.removeProperty("view-transition-name");
  if (transition) transition.finished.then(clear, clear);
  return clear;
}

/** The on-screen poster for a title (see mediaKey), if visible (cards can repeat). */
export function findVisiblePoster(key: string) {
  const candidates = document.querySelectorAll<HTMLElement>(
    `[data-vt-poster="${CSS.escape(key)}"]`,
  );
  return Array.from(candidates).find(inViewport) ?? null;
}

/**
 * Morph items between two layouts of the same collection (grid ⇄ list).
 * Only items visible before the change get a name, capped to keep the
 * number of animated snapshots small.
 */
export function morphCollection(
  container: HTMLElement | null,
  update: () => void,
  limit = 36,
) {
  if (!container || !supportsViewTransitions()) {
    update();
    return null;
  }

  const ids: string[] = [];
  const named: HTMLElement[] = [];
  container.querySelectorAll<HTMLElement>("[data-vt-poster]").forEach((el) => {
    const id = el.dataset.vtPoster;
    if (!id || ids.length >= limit || ids.includes(id) || !inViewport(el)) return;
    ids.push(id);
    el.style.setProperty("view-transition-name", `ak-item-${id}`);
    named.push(el);
  });

  const transition = startViewTransition(() => {
    flushSync(update);
    const seen = new Set<string>();
    container.querySelectorAll<HTMLElement>("[data-vt-poster]").forEach((el) => {
      const id = el.dataset.vtPoster;
      if (!id || seen.has(id) || !ids.includes(id)) return;
      seen.add(id);
      el.style.setProperty("view-transition-name", `ak-item-${id}`);
      named.push(el);
    });
  }, "layout");

  const clear = () =>
    named.forEach((el) => el.style.removeProperty("view-transition-name"));
  transition?.finished.then(clear, clear);
  return transition;
}

/* ─────────────────────────── Navigation ─────────────────────────── */

export interface TransitionNavigateOptions extends NavigateOptions {
  transition?: TransitionKind;
  /** Runs right before the old snapshot is taken (name the source element) */
  before?: () => void;
  /** Runs after the new route committed, before the new snapshot (name the target) */
  after?: () => void;
}

/**
 * `navigate()` wrapped in a view transition. Works for pushes and for
 * history steps (`navigateWithTransition(-1)`).
 */
export function useViewTransitionNavigate() {
  const navigate = useNavigate();

  return useCallback(
    (to: To | number, options: TransitionNavigateOptions = {}) => {
      const { transition = "swap", before, after, ...navigateOptions } = options;
      const go = () =>
        typeof to === "number" ? navigate(to) : navigate(to, navigateOptions);

      if (!supportsViewTransitions()) {
        go();
        return null;
      }

      before?.();
      const handle = startViewTransition(async () => {
        const committed = nextRouteCommit();
        flushSync(go);
        await committed;
        after?.();
      }, transition);
      return handle;
    },
    [navigate],
  );
}
