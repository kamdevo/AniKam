import type { Transition } from "framer-motion";

/**
 * Spring presets, expressed the way Apple tunes them: no overshoot by default,
 * a little bounce only when a gesture carried momentum into the motion.
 * (Motion's `bounce` ≈ 1 − Apple damping ratio, `duration` ≈ response.)
 */
export const spring = {
  /** Default UI motion: critically damped, response 0.4 */
  default: { type: "spring", bounce: 0, duration: 0.4 },
  /** Small controls (segmented pill, toggles): response 0.3 */
  snappy: { type: "spring", bounce: 0, duration: 0.3 },
  /** Large surfaces settling into place */
  gentle: { type: "spring", bounce: 0, duration: 0.55 },
  /** After a flick or drag release: damping ≈ 0.8 */
  momentum: { type: "spring", bounce: 0.2, duration: 0.4 },
  /** Drawer / sheet: damping 0.8, response 0.3 */
  sheet: { type: "spring", bounce: 0.2, duration: 0.3 },
} satisfies Record<string, Transition>;

/**
 * Where a flick would come to rest, using Apple's exponential deceleration
 * (from the "Designing Fluid Interfaces" sample code).
 * decelerationRate ≈ 0.998 feels like normal scrolling, 0.99 is snappier.
 */
export function project(velocity: number, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Progressive resistance past a boundary instead of a hard stop. */
export function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}
