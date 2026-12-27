import { forwardRef, type MouseEvent } from "react";
import {
  Link,
  createPath,
  useLocation,
  useResolvedPath,
  type LinkProps,
} from "react-router-dom";
import {
  POSTER_TRANSITION_NAME,
  nameForTransition,
  supportsViewTransitions,
  useViewTransitionNavigate,
  type TransitionKind,
} from "@/lib/view-transitions";

export interface TransitionLinkProps extends LinkProps {
  /** Choreography to use for this navigation (see lib/view-transitions) */
  vt?: TransitionKind;
  /** Element that should morph into the destination's poster */
  sharedElement?: () => HTMLElement | null | undefined;
}

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.metaKey || event.altKey || event.ctrlKey || event.shiftKey;
}

/**
 * Drop-in `<Link>` that navigates inside a View Transition. Modified clicks
 * (new tab, etc.), non-primary buttons and browsers without the API fall
 * through to the normal link behavior.
 */
export const TransitionLink = forwardRef<HTMLAnchorElement, TransitionLinkProps>(
  function TransitionLink(
    {
      vt = "swap",
      sharedElement,
      onClick,
      to,
      replace,
      state,
      target,
      preventScrollReset,
      relative,
      ...props
    },
    ref,
  ) {
    const navigate = useViewTransitionNavigate();
    const location = useLocation();
    const path = useResolvedPath(to, { relative });

    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        isModifiedClick(event) ||
        (target && target !== "_self") ||
        !supportsViewTransitions()
      ) {
        return;
      }

      event.preventDefault();
      const samePlace = createPath(location) === createPath(path);
      if (samePlace && state === undefined) return;

      let clear: (() => void) | undefined;
      const handle = navigate(to, {
        replace: replace ?? samePlace,
        state,
        preventScrollReset,
        relative,
        transition: vt,
        before: () => {
          clear = nameForTransition(sharedElement?.(), POSTER_TRANSITION_NAME);
        },
      });
      if (clear) handle?.finished.then(clear, clear);
    };

    return (
      <Link
        ref={ref}
        to={to}
        replace={replace}
        state={state}
        target={target}
        preventScrollReset={preventScrollReset}
        relative={relative}
        onClick={handleClick}
        {...props}
      />
    );
  },
);
