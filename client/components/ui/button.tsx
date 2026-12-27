import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Capsule buttons. Feedback happens on pointer-down (scale 0.97, 90ms) and
 * eases back on release; hover only shifts the fill, never the layout.
 */
const buttonVariants = cva(
  "pressable inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow,opacity] duration-200 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** Filled tint: the one primary action on a screen */
        default:
          "bg-primary text-primary-foreground hover:bg-primary/90 shadow-[inset_0_1px_0_hsl(0_0%_100%/0.18)]",
        /** High-emphasis neutral (like Apple TV's white "Play" button) */
        contrast: "bg-foreground text-background hover:bg-foreground/90",
        /** Tinted: primary hue at low opacity */
        tinted:
          "bg-primary/15 text-primary-light hover:bg-primary/25",
        /** Gray fill for secondary actions */
        secondary:
          "bg-white/[0.08] text-foreground hover:bg-white/[0.12]",
        outline:
          "bg-white/[0.08] text-foreground hover:bg-white/[0.12]",
        /** Light translucent material, for controls placed over imagery */
        glass: "material-glass text-white hover:bg-white/20",
        ghost:
          "text-foreground-secondary hover:bg-white/[0.07] hover:text-foreground",
        destructive:
          "bg-destructive/15 text-destructive hover:bg-destructive/25",
        link: "rounded-md text-primary-light underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        default: "h-10 px-5 text-[0.9375rem]",
        sm: "h-8 px-3.5 text-[0.8125rem] [&_svg]:size-3.5",
        lg: "h-12 px-7 text-[1rem] [&_svg]:size-[1.125rem]",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8 [&_svg]:size-3.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...(asChild ? {} : { type: type ?? "button" })}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
