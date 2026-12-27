import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * default: opaque grouped surface (content cards)
   * material: translucent thick material (floating panels)
   * hover / elevated / glow: kept for compatibility, map to the surface
   */
  variant?: "default" | "material" | "hover" | "glow" | "elevated";
  elevation?: 1 | 2 | 3 | 4;
  children: React.ReactNode;
}

/** Apple-style grouped surface. Depth comes from layering, not borders. */
const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, variant = "default", elevation: _elevation, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          variant === "material" ? "material-thick rounded-2xl" : "surface",
          variant === "elevated" && "shadow-float",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);

GlassCard.displayName = "GlassCard";

export { GlassCard };
