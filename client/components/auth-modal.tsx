import { useId, useState, type FormEvent } from "react";
import { Eye, EyeOff, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { CustomModal } from "@/components/custom-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type Mode = "login" | "register";

interface FormErrors {
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-in sheet: a bottom sheet on phones, a centered card on larger
 * screens. Errors are validated inline, next to the field they belong to,
 * once the field has been left or the form submitted.
 */
export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState<"form" | "demo" | "google" | null>(null);
  const { login, register, loginWithDemo, signInWithOAuth } = useAuth();
  const titleId = useId();

  const [form, setForm] = useState({ username: "", email: "", password: "", confirmPassword: "" });

  const validate = (values = form, which: Mode = mode): FormErrors => {
    const next: FormErrors = {};
    if (which === "register") {
      if (!values.username.trim()) next.username = "Choose a username.";
      else if (values.username.trim().length < 3) next.username = "Use at least 3 characters.";
      if (values.password.length < 6) next.password = "Use at least 6 characters.";
      if (values.confirmPassword !== values.password) next.confirmPassword = "Passwords don't match.";
    } else if (!values.password) {
      next.password = "Enter your password.";
    }
    if (!EMAIL.test(values.email.trim())) next.email = "Enter a valid email address.";
    return next;
  };

  const set = (field: keyof typeof form, value: string) => {
    const values = { ...form, [field]: value };
    setForm(values);
    // Once a field has an error, re-check it live so it clears as soon as it's fixed
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: validate(values)[field] }));
  };

  const blur = (field: keyof FormErrors) => {
    if (!form[field]) return;
    setErrors((prev) => ({ ...prev, [field]: validate()[field] }));
  };

  const finish = () => {
    setForm({ username: "", email: "", password: "", confirmPassword: "" });
    setErrors({});
    onSuccess?.();
    onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    setSubmitting("form");
    try {
      if (mode === "login") {
        await login({ email: form.email.trim(), password: form.password });
        toast.success("Welcome back!");
      } else {
        await register({ ...form, email: form.email.trim(), username: form.username.trim() });
        toast.success("Your account is ready. Welcome to AniKam!");
      }
      finish();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : mode === "login" ? "Couldn't sign in." : "Couldn't create your account.",
      );
    } finally {
      setSubmitting(null);
    }
  };

  const demo = async () => {
    setSubmitting("demo");
    try {
      await loginWithDemo();
      toast.success("You're exploring with the demo account.");
      finish();
    } catch {
      toast.error("The demo account isn't available right now.");
    } finally {
      setSubmitting(null);
    }
  };

  const google = async () => {
    setSubmitting("google");
    try {
      // Redirects to Google, then back to /auth/callback
      await signInWithOAuth("google");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't continue with Google.");
      setSubmitting(null);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors({});
  };

  const busy = submitting !== null;

  return (
    <CustomModal isOpen={isOpen} onClose={onClose} ariaLabel={mode === "login" ? "Sign in" : "Create account"}>
      <div className="relative px-5 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 hidden h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-foreground-secondary transition-colors hover:bg-white/[0.14] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center">
          <h2 id={titleId} className="type-title-2 text-foreground">
            {mode === "login" ? "Welcome Back" : "Create Your Account"}
          </h2>
          <p className="type-subhead mt-1 text-foreground-secondary">
            {mode === "login"
              ? "Sign in to sync your library and ratings."
              : "Track everything you watch and read."}
          </p>
        </div>

        <SegmentedControl
          aria-label="Sign in or create an account"
          className="mt-5"
          fill
          value={mode}
          onValueChange={switchMode}
          options={[
            { value: "login", label: "Sign In" },
            { value: "register", label: "Create Account" },
          ]}
        />

        <Button
          type="button"
          variant="contrast"
          size="lg"
          className="mt-5 w-full"
          onClick={google}
          disabled={busy}
        >
          <GoogleMark />
          {submitting === "google" ? "Opening Google…" : "Continue with Google"}
        </Button>

        <div className="type-footnote my-5 flex items-center gap-3 text-foreground-tertiary">
          <span className="h-px flex-1 bg-white/10" />
          or use email
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <form noValidate onSubmit={submit} className="space-y-3.5">
          {mode === "register" && (
            <Field label="Username" error={errors.username} htmlFor="auth-username">
              <Input
                id="auth-username"
                autoComplete="username"
                value={form.username}
                onChange={(e) => set("username", e.target.value)}
                onBlur={() => blur("username")}
                aria-invalid={!!errors.username}
                aria-describedby={errors.username ? "auth-username-error" : undefined}
              />
            </Field>
          )}
          <Field label="Email" error={errors.email} htmlFor="auth-email">
            <Input
              id="auth-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              onBlur={() => blur("email")}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "auth-email-error" : undefined}
            />
          </Field>
          <Field label="Password" error={errors.password} htmlFor="auth-password">
            <div className="relative">
              <Input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                onBlur={() => blur("password")}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? "auth-password-error" : undefined}
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-foreground-tertiary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          {mode === "register" && (
            <Field label="Confirm Password" error={errors.confirmPassword} htmlFor="auth-confirm">
              <Input
                id="auth-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => set("confirmPassword", e.target.value)}
                onBlur={() => blur("confirmPassword")}
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={errors.confirmPassword ? "auth-confirm-error" : undefined}
              />
            </Field>
          )}

          <Button type="submit" size="lg" className="!mt-5 w-full" disabled={busy}>
            {submitting === "form"
              ? mode === "login"
                ? "Signing In…"
                : "Creating Account…"
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </Button>
        </form>

        <button
          type="button"
          onClick={demo}
          disabled={busy}
          className="type-subhead mx-auto mt-4 flex items-center gap-1.5 rounded-full px-3 py-2 font-medium text-primary-light transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {submitting === "demo" ? "Starting demo…" : "Explore with a demo account"}
        </button>

        <p className="type-caption mt-4 text-center text-foreground-tertiary">
          Your library is stored on this device. Signing in keeps your profile in sync.
        </p>
      </div>
    </CustomModal>
  );
}

function Field({
  label,
  error,
  htmlFor,
  children,
}: {
  label: string;
  error?: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="type-footnote mb-1.5 block font-medium text-foreground-secondary">
        {label}
      </label>
      {children}
      <p
        id={`${htmlFor}-error`}
        role={error ? "alert" : undefined}
        className={cn("type-footnote mt-1 text-destructive", !error && "sr-only")}
      >
        {error}
      </p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="!size-[18px]">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58V6.61H1.28a12 12 0 0 0 0 10.78l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.97 11.97 0 0 0 1.28 6.61l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
    </svg>
  );
}
