import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * GSAP eases matching the CSS motion tokens:
 * - out: entrances and anything responding to the user (≈ cubic-bezier(.23,1,.32,1))
 * - inOut: on-screen elements moving from one place to another
 * - exit: things leaving, slightly faster at the end
 */
export const EASE = {
  out: "power3.out",
  outStrong: "expo.out",
  inOut: "power2.inOut",
  exit: "power2.in",
} as const;

/** Media query GSAP's matchMedia uses to branch full vs. reduced motion. */
export const MOTION_QUERIES = {
  full: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
} as const;

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(MOTION_QUERIES.reduced).matches
  );
}

export { gsap, ScrollTrigger, useGSAP };
