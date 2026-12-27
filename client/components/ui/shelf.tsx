import {
  Children,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { TransitionLink as Link } from "@/components/transition-link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { AnimeCardSkeleton } from "./anime-card-skeleton";

interface ShelfProps {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  children?: ReactNode;
  /** Width of each item relative to the visible track */
  itemClassName?: string;
  loading?: boolean;
  skeletonCount?: number;
  className?: string;
}

const DEFAULT_ITEM =
  "w-[40%] sm:w-[28%] md:w-[21.5%] lg:w-[16.8%] xl:w-[13.9%]";

/**
 * Horizontal shelf. Uses native scrolling with snap points, so touch and
 * trackpads get the platform's own momentum, deceleration and rubber-banding.
 * Paging buttons appear for pointer users and reflect when an edge is reached.
 */
export function Shelf({
  title,
  subtitle,
  href,
  linkLabel = "See All",
  children,
  itemClassName = DEFAULT_ITEM,
  loading,
  skeletonCount = 8,
  className,
}: ShelfProps) {
  const headingId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [measure, loading, children]);

  const page = (direction: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({
      left: direction * el.clientWidth * 0.82,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const items = loading
    ? Array.from({ length: skeletonCount }, (_, i) => <AnimeCardSkeleton key={i} />)
    : Children.toArray(children);

  return (
    <section aria-labelledby={headingId} className={cn("py-5 sm:py-7", className)}>
      <div className="page mb-3 flex items-end justify-between gap-4 sm:mb-4">
        <div className="min-w-0">
          <h2 id={headingId} className="type-title-2 text-foreground">
            {title}
          </h2>
          {subtitle && (
            <p className="type-subhead mt-0.5 text-foreground-secondary">{subtitle}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {href && (
            <Link
              vt="tab"
              to={href}
              className="pressable type-subhead mr-1 rounded-md font-medium text-primary-light hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {linkLabel}
            </Link>
          )}
          <div className="hidden gap-1.5 md:flex">
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label={`Scroll ${title} back`}
              disabled={edges.start}
              onClick={() => page(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label={`Scroll ${title} forward`}
              disabled={edges.end}
              onClick={() => page(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>

      <div
        ref={scroller}
        className="page-inset no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 pt-1.5 sm:gap-4"
      >
        {items.map((item, index) => (
          <div key={index} className={cn("shrink-0 snap-start", itemClassName)}>
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}
