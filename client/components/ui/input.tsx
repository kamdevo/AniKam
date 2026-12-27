import * as React from "react";

import { cn } from "@/lib/utils";

/** Filled field, no border: the fill carries the affordance, focus adds a tint ring. */
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border-0 bg-white/[0.07] px-3.5 text-[0.9375rem] text-foreground shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.04)] transition-[background-color,box-shadow] duration-200 ease-smooth placeholder:text-foreground-tertiary hover:bg-white/[0.09] focus-visible:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 disabled:cursor-not-allowed disabled:opacity-50 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/70",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
