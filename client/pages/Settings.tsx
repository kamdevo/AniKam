import { useState, type ReactNode } from "react";
import { ChevronRight, Download, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { RobustAvatar, getInitials } from "@/components/robust-avatar";
import { TransitionLink } from "@/components/transition-link";
import { PageHeader } from "@/components/ui/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/auth-context";
import { useLibrary } from "@/hooks/use-library";
import { LibraryStorage } from "@/lib/library-storage";
import { useViewTransitionNavigate } from "@/lib/view-transitions";
import { cn } from "@/lib/utils";

/** Settings as grouped, inset lists: one idea per row, footnotes below. */
export default function Settings() {
  const { user, logout } = useAuth();
  const library = useLibrary();
  const navigate = useViewTransitionNavigate();
  const [confirmClear, setConfirmClear] = useState(false);

  if (!user) return null;
  const name = user.displayName || user.username;

  const exportLibrary = () => {
    const blob = new Blob([JSON.stringify(library, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `anikam-library-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const clearLibrary = () => {
    const previous = LibraryStorage.getLibrary();
    LibraryStorage.saveLibrary([]);
    toast("Library cleared", {
      description: `${previous.length} titles removed`,
      action: { label: "Undo", onClick: () => LibraryStorage.saveLibrary(previous) },
    });
  };

  return (
    <div className="page max-w-3xl pb-16 pt-nav">
      <PageHeader title="Settings" />

      <div className="space-y-8">
        <Group>
          <RowLink to="/profile">
            <RobustAvatar src={user.avatar} fallback={getInitials(name)} alt="" className="h-12 w-12 text-lg" />
            <div className="min-w-0 flex-1">
              <p className="type-headline line-clamp-1 text-foreground">{name}</p>
              <p className="type-footnote line-clamp-1 text-foreground-secondary">
                {user.isDemo ? "Demo account" : user.email}
              </p>
            </div>
          </RowLink>
        </Group>

        <Group title="Account">
          <Row label="Username" value={`@${user.username}`} />
          <Row label="Email" value={user.email} />
        </Group>

        <Group
          title="Library"
          footnote={`${library.length} ${library.length === 1 ? "title is" : "titles are"} stored on this device.`}
        >
          <RowButton icon={Download} onClick={exportLibrary} disabled={!library.length}>
            Export Library
          </RowButton>
          <RowButton icon={Trash2} destructive onClick={() => setConfirmClear(true)} disabled={!library.length}>
            Clear Library…
          </RowButton>
        </Group>

        <Group>
          <RowButton
            icon={LogOut}
            destructive
            onClick={() => {
              logout();
              navigate("/", { transition: "tab" });
            }}
          >
            Sign Out
          </RowButton>
        </Group>

        <p className="type-footnote px-1 text-center text-foreground-tertiary">
          Anime and manga data from MyAnimeList, via the Tenrai API.
        </p>
      </div>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear your whole library?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes all {library.length} titles, with their progress and ratings, from this device.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={clearLibrary} className="bg-destructive text-white hover:bg-destructive/90">
              Clear Library
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ──────────────────────────── Grouped list ──────────────────────────── */

function Group({ title, footnote, children }: { title?: string; footnote?: string; children: ReactNode }) {
  return (
    <section>
      {title && (
        <h2 className="type-footnote mb-2 px-4 font-medium uppercase tracking-[0.04em] text-foreground-tertiary">
          {title}
        </h2>
      )}
      <div className="surface divide-y divide-white/[0.06] overflow-hidden">{children}</div>
      {footnote && <p className="type-footnote mt-2 px-4 text-foreground-tertiary">{footnote}</p>}
    </section>
  );
}

function Row({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 px-4 py-2.5">
      <span className="type-body text-foreground">{label}</span>
      <span className="type-body min-w-0 truncate text-right text-foreground-secondary">{value}</span>
    </div>
  );
}

const rowInteractive =
  "flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/[0.04] focus-visible:bg-white/[0.06] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40";

function RowLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <TransitionLink to={to} vt="swap" className={cn(rowInteractive, "py-3")}>
      {children}
      <ChevronRight className="h-4 w-4 shrink-0 text-foreground-tertiary" />
    </TransitionLink>
  );
}

function RowButton({
  icon: Icon,
  destructive,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: React.ComponentType<{ className?: string }>;
  destructive?: boolean;
}) {
  return (
    <button type="button" className={rowInteractive} {...props}>
      <Icon className={cn("h-[18px] w-[18px]", destructive ? "text-destructive" : "text-primary-light")} />
      <span className={cn("type-body", destructive ? "text-destructive" : "text-foreground")}>{children}</span>
    </button>
  );
}
