import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Settings, Sparkles, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "sonner";
import { RobustAvatar, getInitials } from "@/components/robust-avatar";

export function UserProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!user) return null;

  const name = user.displayName || user.username;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success("Signed out");
    } catch {
      toast.error("Couldn't sign out. Try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="pressable rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label={`Account menu for ${name}`}
      >
        <RobustAvatar src={user.avatar} fallback={getInitials(name)} alt="" size="sm" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end">
        <div className="flex items-center gap-3 px-3 pb-2.5 pt-2">
          <RobustAvatar src={user.avatar} fallback={getInitials(name)} alt="" size="md" />
          <div className="min-w-0">
            <p className="truncate text-[0.9375rem] font-semibold">{name}</p>
            <p className="truncate text-[0.8125rem] text-foreground-secondary">
              {user.email}
            </p>
            {user.isDemo && (
              <p className="mt-0.5 flex items-center gap-1 text-[0.75rem] text-warning">
                <Sparkles className="h-3 w-3" />
                Demo account
              </p>
            )}
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/profile")}>
          <UserRound className="text-foreground-secondary" />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/settings")}>
          <Settings className="text-foreground-secondary" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onSelect={handleLogout}
          disabled={isLoggingOut}
        >
          <LogOut />
          {isLoggingOut ? "Signing out…" : "Sign Out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
