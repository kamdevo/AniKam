import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Plus, Star } from "lucide-react";
import type { AnimeMedia } from "@shared/anime";
import { TransitionLink } from "@/components/transition-link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrary, useLibraryActions } from "@/hooks/use-library";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { libraryStatusLabel, mediaHref, mediaKey, mediaMeta } from "@/lib/media";
import { project } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface HeroCarouselProps {
  items: AnimeMedia[];
  loading?: boolean;
  eyebrow?: string;
}

const DRAG_THRESHOLD = 10;

/**
 * Featured carousel. Slides are stacked; GSAP cross-fades the backdrop and
 * staggers the copy in from the direction of travel. Dragging tracks the
 * pointer, and on release the velocity is projected forward (Apple's
 * deceleration curve) to decide whether to advance, so a flick throws it.
 * Every tween starts from the current on-screen value, so changing your
 * mind mid-animation never jumps.
 */
export function HeroCarousel({ items, loading, eyebrow = "New this season" }: HeroCarouselProps) {
  const root = useRef<HTMLElement>(null);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  const posters = useRef<(HTMLDivElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const library = useLibrary();
  const { add, authModal } = useLibraryActions();
  const count = items.length;

  const parts = (i: number) =>
    slides.current[i]?.querySelectorAll<HTMLElement>("[data-hero-part]") ?? [];

  // Put every slide in its resting state whenever the set changes
  useGSAP(
    () => {
      slides.current.forEach((slide, i) => {
        if (!slide) return;
        const active = i === indexRef.current;
        gsap.set(slide, { autoAlpha: active ? 1 : 0 });
        gsap.set(parts(i), { x: 0, opacity: 1 });
      });
    },
    { scope: root, dependencies: [items.map((m) => m.id).join()] },
  );

  // Only the visible slide is reachable by keyboard and assistive tech
  useEffect(() => {
    slides.current.forEach((slide, i) => {
      if (slide) slide.inert = i !== index;
    });
  }, [index, count]);

  const { contextSafe } = useGSAP({ scope: root });

  const goTo = contextSafe((next: number, direction: 1 | -1) => {
    const from = indexRef.current;
    if (!count || next === from) return;
    const outgoing = slides.current[from];
    const incoming = slides.current[next];
    if (!outgoing || !incoming) return;

    const shift = prefersReducedMotion() ? 0 : 56;
    gsap.to(outgoing, { autoAlpha: 0, duration: 0.5, ease: EASE.inOut, overwrite: "auto" });
    gsap.to(parts(from), {
      x: -direction * shift,
      opacity: 0,
      duration: 0.32,
      ease: EASE.exit,
      stagger: 0.02,
      overwrite: "auto",
    });

    const incomingParts = parts(next);
    const alreadyVisible = Number(gsap.getProperty(incoming, "opacity")) > 0.05;
    gsap.to(incoming, { autoAlpha: 1, duration: 0.5, ease: EASE.inOut, overwrite: "auto" });
    if (!alreadyVisible) gsap.set(incomingParts, { x: direction * shift, opacity: 0 });
    gsap.to(incomingParts, {
      x: 0,
      opacity: 1,
      duration: 0.62,
      ease: EASE.out,
      stagger: 0.045,
      delay: 0.06,
      overwrite: "auto",
    });

    indexRef.current = next;
    setIndex(next);
  });

  const step = useCallback(
    (direction: 1 | -1) => {
      if (!count) return;
      goTo((indexRef.current + direction + count) % count, direction);
    },
    [count, goTo],
  );

  /* ───────── Drag / swipe with momentum projection ───────── */
  const drag = useRef({
    active: false,
    tracking: false,
    pointerId: 0,
    startX: 0,
    startY: 0,
    dx: 0,
    samples: [] as { x: number; t: number }[],
    suppressClick: false,
  });

  const onPointerDown = (event: React.PointerEvent) => {
    if (count < 2 || (event.pointerType === "mouse" && event.button !== 0)) return;
    const d = drag.current;
    d.tracking = true;
    d.active = false;
    d.pointerId = event.pointerId;
    d.startX = event.clientX;
    d.startY = event.clientY;
    d.dx = 0;
    d.samples = [{ x: event.clientX, t: event.timeStamp }];
  };

  const onPointerMove = contextSafe((event: React.PointerEvent) => {
    const d = drag.current;
    if (!d.tracking || event.pointerId !== d.pointerId) return;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;

    if (!d.active) {
      if (Math.abs(dy) > DRAG_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
        d.tracking = false; // vertical scroll wins
        return;
      }
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      d.active = true;
      root.current?.setPointerCapture(event.pointerId);
    }

    d.dx = dx;
    d.samples.push({ x: event.clientX, t: event.timeStamp });
    if (d.samples.length > 6) d.samples.shift();
    // Copy follows the finger; the backdrop lags a little for depth
    gsap.set(parts(indexRef.current), { x: dx * 0.6 });
  });

  const endDrag = contextSafe((event: React.PointerEvent) => {
    const d = drag.current;
    if (!d.tracking || event.pointerId !== d.pointerId) return;
    d.tracking = false;
    if (!d.active) return;
    d.active = false;
    d.suppressClick = true;
    root.current?.releasePointerCapture?.(event.pointerId);

    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const elapsed = Math.max(1, last.t - first.t);
    const velocity = ((last.x - first.x) / elapsed) * 1000; // px/s
    const projected = d.dx + project(velocity);
    const width = root.current?.clientWidth ?? window.innerWidth;

    if (Math.abs(projected) > width * 0.22) {
      step(projected < 0 ? 1 : -1);
    } else {
      gsap.to(parts(indexRef.current), {
        x: 0,
        duration: 0.5,
        ease: EASE.out,
        overwrite: "auto",
      });
    }
  });

  // A drag shouldn't also count as a click on whatever it started over
  const onClickCapture = (event: React.MouseEvent) => {
    if (drag.current.suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.suppressClick = false;
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  };

  if (loading || !count) {
    return (
      <section aria-hidden="true" className="relative h-[clamp(30rem,78svh,44rem)] overflow-hidden">
        <div className="page flex h-full items-end pb-16 md:items-center md:pb-0">
          <div className="w-full max-w-xl space-y-4">
            <Skeleton className="h-3 w-40 rounded" />
            <Skeleton className="h-14 w-4/5 rounded-xl" />
            <Skeleton className="h-4 w-2/3 rounded" />
            <Skeleton className="h-12 w-72 rounded-full" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label="Featured titles"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
      className="relative h-[clamp(32rem,80svh,46rem)] touch-pan-y select-none overflow-clip"
    >
      {items.map((media, i) => {
        const entry = library.find((item) => mediaKey(item) === mediaKey(media));
        return (
          <div
            key={media.id}
            ref={(el) => (slides.current[i] = el)}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${media.title}`}
            className="absolute inset-0"
            style={{ visibility: i === 0 ? "visible" : "hidden" }}
          >
            {/* Backdrop: the cover itself on phones, a soft-focus wash on larger screens */}
            <div aria-hidden="true" className="absolute inset-0 overflow-clip">
              <img
                src={media.coverImage}
                alt=""
                draggable={false}
                loading={i === 0 ? "eager" : "lazy"}
                className="h-full w-full object-cover object-[50%_20%] md:scale-125 md:opacity-70 md:blur-[64px] md:saturate-150"
              />
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(0deg,hsl(var(--background))_4%,hsl(var(--background)/0.75)_32%,hsl(var(--background)/0.1)_70%)] md:bg-[linear-gradient(90deg,hsl(var(--background))_6%,hsl(var(--background)/0.55)_52%,hsl(var(--background)/0.15)),linear-gradient(0deg,hsl(var(--background))_2%,transparent_45%)]"
            />

            <div className="page relative grid h-full grid-cols-1 items-end gap-14 pb-20 pt-nav md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:pb-10">
              <div className="max-w-[38rem]">
                <p data-hero-part className="type-eyebrow mb-3 text-white/75">
                  {eyebrow} · #{i + 1}
                </p>
                <h2
                  data-hero-part
                  className="type-display line-clamp-3 pb-[0.14em] text-white [font-size:clamp(2.25rem,1.2rem+3.4vw,4.25rem)]"
                >
                  {media.title}
                </h2>
                <p
                  data-hero-part
                  className="type-callout mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-white/80"
                >
                  {media.rating > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <Star className="h-3.5 w-3.5 fill-[#ffd60a] text-[#ffd60a]" />
                      <span className="tabular">{media.rating.toFixed(1)}</span>
                    </span>
                  )}
                  {[mediaMeta(media), media.genres.slice(0, 3).join(", ")]
                    .filter(Boolean)
                    .map((text) => (
                      <span key={text} className="contents">
                        <span aria-hidden="true">·</span>
                        <span>{text}</span>
                      </span>
                    ))}
                </p>
                {media.description && (
                  <p
                    data-hero-part
                    className="type-body mt-4 line-clamp-3 hidden max-w-[34rem] text-white/75 sm:block"
                  >
                    {media.description}
                  </p>
                )}
                <div data-hero-part className="mt-7 flex flex-wrap gap-3">
                  <Button asChild variant="contrast" size="lg">
                    <TransitionLink
                      to={mediaHref(media)}
                      state={{ media }}
                      vt="detail"
                      sharedElement={() => {
                        const poster = posters.current[i];
                        return poster && poster.offsetParent !== null ? poster : null;
                      }}
                    >
                      View Details
                    </TransitionLink>
                  </Button>
                  <Button
                    variant="glass"
                    size="lg"
                    onClick={() => add(media, entry?.userStatus ?? "planning")}
                    aria-label={
                      entry
                        ? `${media.title} is in your library as ${libraryStatusLabel(entry.userStatus, media.type)}`
                        : `Add ${media.title} to Library`
                    }
                  >
                    {entry ? <Check /> : <Plus />}
                    {entry ? libraryStatusLabel(entry.userStatus, media.type) : "Add to Library"}
                  </Button>
                </div>
              </div>

              <div
                ref={(el) => (posters.current[i] = el)}
                data-hero-part
                className="relative hidden aspect-[2/3] w-[clamp(13rem,20vw,19rem)] overflow-hidden rounded-[1.125rem] bg-white/[0.06] shadow-hero md:block"
              >
                <img
                  src={media.coverImage}
                  alt=""
                  draggable={false}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 rounded-[1.125rem] ring-1 ring-inset ring-white/10" />
              </div>
            </div>
          </div>
        );
      })}

      {/* Paging: dots for everyone, arrows for pointer users */}
      {count > 1 && (
        <div className="page pointer-events-none absolute inset-x-0 bottom-6 flex items-center justify-between gap-4">
          <div className="pointer-events-auto flex items-center gap-1.5" role="group" aria-label="Choose a featured title">
            {items.map((media, i) => (
              <button
                key={media.id}
                type="button"
                aria-label={`Show ${media.title}`}
                aria-current={i === index}
                onClick={() => goTo(i, i > index ? 1 : -1)}
                className="group/dot flex h-6 items-center focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-[width,background-color] duration-500 ease-smooth group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-ring",
                    i === index ? "w-7 bg-white" : "w-1.5 bg-white/35 group-hover/dot:bg-white/60",
                  )}
                />
              </button>
            ))}
          </div>
          <div className="pointer-events-auto hidden gap-2 md:flex">
            <Button variant="glass" size="icon-sm" aria-label="Previous featured title" onClick={() => step(-1)}>
              <ChevronLeft />
            </Button>
            <Button variant="glass" size="icon-sm" aria-label="Next featured title" onClick={() => step(1)}>
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}

      {authModal}
    </section>
  );
}
