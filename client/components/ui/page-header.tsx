import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Large title header: the first thing on every top-level screen. */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 pb-6 pt-8 sm:flex-row sm:items-end sm:justify-between sm:pb-8 sm:pt-12",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="type-large-title text-foreground">{title}</h1>
        {subtitle && (
          <p className="type-body mt-2 max-w-2xl text-foreground-secondary">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Calm empty / error state: symbol, one-line headline, one sentence, one action. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = "default",
  className,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  tone?: "default" | "error";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center px-6 py-16 text-center sm:py-20",
        className,
      )}
    >
      <div
        className={cn(
          "mb-5 flex h-16 w-16 items-center justify-center rounded-full",
          tone === "error" ? "bg-destructive/[0.12]" : "bg-white/[0.06]",
        )}
      >
        <Icon
          className={cn(
            "h-7 w-7",
            tone === "error" ? "text-destructive" : "text-foreground-secondary",
          )}
        />
      </div>
      <h2 className="type-title-3 text-foreground">{title}</h2>
      {description && (
        <p className="type-callout mt-1.5 max-w-sm text-foreground-secondary">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>
      )}
    </div>
  );
}

/** Small section heading used inside detail and settings screens */
export function SectionTitle({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <h2 id={id} className={cn("type-title-3 mb-3 text-foreground", className)}>
      {children}
    </h2>
  );
}
