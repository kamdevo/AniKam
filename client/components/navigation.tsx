import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { TransitionLink as Link } from "./transition-link";
import { motion } from "framer-motion";
import { Compass, Library, Search, Sparkles, UserRound } from "lucide-react";
import { Button } from "./ui/button";
import { AuthModal } from "./auth-modal";
import { UserProfile } from "./user-profile";
import { RobustAvatar, getInitials } from "./robust-avatar";
import { useAuth } from "@/contexts/auth-context";
import { useScrolled } from "@/hooks/use-scrolled";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import NavLogo from "../assets/logo.png";

interface NavigationProps {
  onSearch?: (query: string) => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Discover", icon: Sparkles },
  { href: "/catalog", label: "Catalog", icon: Compass },
  { href: "/library", label: "Library", icon: Library },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function isTypingTarget(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el?.closest("input, textarea, select, [contenteditable='true']");
}

export function Navigation({ onSearch }: NavigationProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const scrolled = useScrolled(8);
  const [query, setQuery] = useState("");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const onCatalog = location.pathname.startsWith("/catalog");

  // "/" jumps to search from anywhere (the catalog handles its own field)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (onCatalog || isTypingTarget(event.target)) return;
      event.preventDefault();
      if (searchRef.current && searchRef.current.offsetParent !== null) {
        searchRef.current.focus();
      } else {
        navigate("/catalog", { state: { focusSearch: true } });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, onCatalog]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/catalog?q=${encodeURIComponent(trimmed)}`);
    onSearch?.(trimmed);
    setQuery("");
    searchRef.current?.blur();
  };

  return (
    <>
      {/* ───────────── Top bar ───────────── */}
      <header className="vt-site-header fixed inset-x-0 top-0 z-50 h-[var(--nav-h)]">
        {/* Translucent material only once content scrolls underneath */}
        <div
          aria-hidden="true"
          className={cn(
            "material-chrome absolute inset-0 transition-opacity duration-300 ease-smooth",
            scrolled ? "opacity-100" : "opacity-0",
          )}
        />
        {/* Soft legibility scrim while floating over imagery */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 to-transparent transition-opacity duration-300",
            scrolled ? "opacity-0" : "opacity-100",
          )}
        />
        {/* Scroll edge effect instead of a hard divider */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-full h-5 bg-gradient-to-b from-black/35 to-transparent transition-opacity duration-300",
            scrolled ? "opacity-100" : "opacity-0",
          )}
        />

        <div className="page relative grid h-full grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          <Link
            to="/"
            vt="tab"
            className="pressable flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="AniKam, go to Discover"
          >
            <img
              src={NavLogo}
              alt=""
              className="h-7 w-7 rounded-[0.45rem] shadow-[0_1px_2px_hsl(0_0%_0%/0.4)]"
            />
            <span className="text-[1.0625rem] font-semibold tracking-[-0.015em] text-white">
              AniKam
            </span>
          </Link>

          {/* Desktop: centered segmented navigation */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-0.5 rounded-full bg-white/[0.07] p-[3px] shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.05)] md:flex"
          >
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActive(location.pathname, href);
              return (
                <Link
                  key={href}
                  to={href}
                  vt="tab"
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "pressable relative isolate flex h-8 items-center rounded-full px-4 text-[0.875rem] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "text-white"
                      : "text-white/65 hover:text-white",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={spring.snappy}
                      className="absolute inset-0 -z-10 rounded-full bg-white/[0.14] shadow-[0_1px_2px_hsl(0_0%_0%/0.35),inset_0_1px_0_hsl(0_0%_100%/0.08)]"
                    />
                  )}
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-end gap-2">
            {!onCatalog && (
              <form
                role="search"
                onSubmit={handleSearch}
                className="relative hidden md:block"
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search"
                  aria-label="Search anime and manga"
                  className="peer h-9 w-48 rounded-full border-0 bg-white/[0.08] pl-9 pr-8 text-[0.875rem] text-white shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.05)] transition-colors duration-200 placeholder:text-white/45 hover:bg-white/[0.11] focus:bg-white/[0.13] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-60 [&::-webkit-search-cancel-button]:hidden"
                />
                {!query && (
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[5px] px-1.5 font-sans text-[0.6875rem] text-white/45 shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.16)] peer-focus:hidden">
                    /
                  </kbd>
                )}
              </form>
            )}

            {/* Mobile: search jumps to the catalog field */}
            {!onCatalog && (
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="text-white hover:text-white md:hidden"
              >
                <Link
                  to="/catalog"
                  state={{ focusSearch: true }}
                  aria-label="Search"
                >
                  <Search className="!size-5" />
                </Link>
              </Button>
            )}

            <div className="hidden md:block">
              {isAuthenticated ? (
                <UserProfile />
              ) : (
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => setIsAuthModalOpen(true)}
                >
                  Sign In
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ───────────── Mobile tab bar ───────────── */}
      <nav
        aria-label="Primary"
        className="vt-tab-bar material-chrome fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_hsl(0_0%_100%/0.07)] md:hidden"
      >
        <div className="grid h-[3.25rem] grid-cols-4">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(location.pathname, href);
            return (
              <Link
                key={href}
                to={href}
                vt="tab"
                aria-current={active ? "page" : undefined}
                className={cn(
                  "pressable flex flex-col items-center justify-center gap-[3px] text-[0.625rem] font-medium tracking-[0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active ? "text-primary-light" : "text-foreground-tertiary",
                )}
              >
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            );
          })}

          {isAuthenticated && user ? (
            <Link
              to="/profile"
              vt="tab"
              aria-current={location.pathname === "/profile" ? "page" : undefined}
              className={cn(
                "pressable flex flex-col items-center justify-center gap-[3px] text-[0.625rem] font-medium tracking-[0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                location.pathname === "/profile" || location.pathname === "/settings"
                  ? "text-primary-light"
                  : "text-foreground-tertiary",
              )}
            >
              <RobustAvatar
                src={user.avatar}
                fallback={getInitials(user.displayName || user.username)}
                alt=""
                size="xs"
              />
              Profile
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="pressable flex flex-col items-center justify-center gap-[3px] text-[0.625rem] font-medium tracking-[0.01em] text-foreground-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <UserRound className="h-[22px] w-[22px]" strokeWidth={1.75} />
              Sign In
            </button>
          )}
        </div>
      </nav>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => setIsAuthModalOpen(false)}
      />
    </>
  );
}
