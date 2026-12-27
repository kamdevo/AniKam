import * as React from "react";

import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[88px] w-full rounded-xl border-0 bg-white/[0.07] px-3.5 py-3 text-[0.9375rem] leading-relaxed text-foreground shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.04)] transition-[background-color,box-shadow] duration-200 ease-smooth placeholder:text-foreground-tertiary hover:bg-white/[0.09] focus-visible:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
