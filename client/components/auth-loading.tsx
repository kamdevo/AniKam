import { Loader2 } from "lucide-react";

interface AuthLoadingProps {
  message?: string;
}

/** Full-screen hold while a sign-in completes. Calm: one mark, one line. */
export function AuthLoading({ message = "Signing you in…" }: AuthLoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-background px-6 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-[1.25rem] bg-primary shadow-float">
        <span className="type-title-2 font-bold text-white">A</span>
      </div>
      <div className="flex items-center gap-2 text-foreground-secondary">
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
        <p className="type-callout">{message}</p>
      </div>
    </div>
  );
}
