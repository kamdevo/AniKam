import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { spring } from "@/lib/motion";

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  count?: number;
  /** Accessible name when the label is icon-only */
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentOption<T>[];
  size?: "sm" | "md";
  className?: string;
  /** Stretch segments to fill the available width */
  fill?: boolean;
  "aria-label": string;
}

/**
 * Apple-style segmented control. The selection pill is a shared layout
 * element animated with a critically damped spring, so it re-targets from
 * wherever it is if the user taps again mid-flight.
 */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  size = "md",
  className,
  fill = false,
  "aria-label": ariaLabel,
}: SegmentedControlProps<T>) {
  const id = React.useId();
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const delta =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + options.length) % options.length;
    onValueChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex items-center rounded-full bg-white/[0.07] p-[3px] shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.04)]",
        fill && "flex w-full",
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            ref={(el) => (refs.current[index] = el)}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "relative isolate inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              size === "sm"
                ? "h-7 px-3 text-[0.8125rem]"
                : "h-8 px-4 text-[0.875rem]",
              fill && "flex-1",
              selected
                ? "text-foreground"
                : "text-foreground-secondary hover:text-foreground",
            )}
          >
            {selected && (
              <motion.span
                layoutId={`segment-${id}`}
                transition={spring.snappy}
                className="absolute inset-0 -z-10 rounded-full bg-white/[0.14] shadow-[0_1px_2px_hsl(0_0%_0%/0.4),inset_0_1px_0_hsl(0_0%_100%/0.08)]"
              />
            )}
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {option.label}
            {typeof option.count === "number" && (
              <span
                className={cn(
                  "tabular text-[0.75rem]",
                  selected
                    ? "text-foreground-secondary"
                    : "text-foreground-tertiary",
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
