import { useEffect, useLayoutEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { Navigation } from "./components/navigation";
import { NetworkStatusNotification } from "./components/ui/network-status";
import { ProtectedRoute } from "./components/protected-route";
import { AuthProvider } from "./contexts/auth-context";
import { RouteCommitSignal } from "./lib/view-transitions";
import Index from "./pages/Index";
import Catalog from "./pages/Catalog";
import Library from "./pages/Library";
import AnimeDetails from "./pages/AnimeDetails";
import AuthCallback from "./pages/AuthCallback";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import NotFound from "./pages/NotFound";

/**
 * New screens start at the top; Back/Forward return to where you were.
 * Positions are recorded while scrolling (not on exit, when the outgoing
 * page may already have been swapped for a shorter one) and restored
 * before paint, so a returning poster lands on a card that's on screen.
 */
const scrollPositions = new Map<string, number>();

function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const key = location.key;
    const record = () => scrollPositions.set(key, window.scrollY);
    window.addEventListener("scroll", record, { passive: true });
    return () => window.removeEventListener("scroll", record);
  }, [location.key]);

  useLayoutEffect(() => {
    const saved = navigationType === "POP" ? scrollPositions.get(location.key) : undefined;
    window.scrollTo(0, saved ?? 0);
  }, [location.key, navigationType]);

  return null;
}

function Footer() {
  return (
    <footer className="page mt-10 flex flex-col gap-1 border-t border-white/[0.06] py-8 text-foreground-tertiary sm:flex-row sm:justify-between">
      <p className="type-footnote">© {new Date().getFullYear()} AniKam</p>
      <p className="type-footnote">
        Anime and manga data from MyAnimeList, via the Tenrai API.
      </p>
    </footer>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Springs and transforms respect the system "Reduce Motion" setting */}
        <MotionConfig reducedMotion="user">
          <ScrollManager />
          <div className="flex min-h-dvh flex-col bg-background pb-[var(--tabbar-h)] md:pb-0">
            <Navigation />

            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/catalog" element={<Catalog />} />
                <Route path="/library" element={<Library />} />
                <Route path="/anime/:id" element={<AnimeDetails />} />
                <Route
                  path="/manga/:id"
                  element={<AnimeDetails type="manga" />}
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <Settings />
                    </ProtectedRoute>
                  }
                />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>

            <Footer />

            <Toaster
              theme="dark"
              position="top-center"
              duration={3500}
              gap={8}
              toastOptions={{
                className: "!font-sans",
                style: {
                  background: "hsl(240 4% 13% / 0.86)",
                  backdropFilter: "blur(40px) saturate(180%)",
                  WebkitBackdropFilter: "blur(40px) saturate(180%)",
                  border: "none",
                  boxShadow:
                    "inset 0 1px 0 hsl(0 0% 100% / 0.07), 0 0 0 1px hsl(0 0% 100% / 0.06), 0 16px 40px -12px hsl(0 0% 0% / 0.7)",
                  borderRadius: "1rem",
                  color: "hsl(240 10% 96%)",
                  fontSize: "0.875rem",
                },
              }}
            />

            <NetworkStatusNotification />
            <RouteCommitSignal />
          </div>
        </MotionConfig>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
