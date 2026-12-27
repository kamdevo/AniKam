import { useMemo, useRef, useState } from "react";
import { Camera, ImagePlus, Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { CustomModal } from "@/components/custom-modal";
import { RobustAvatar, getInitials } from "@/components/robust-avatar";
import { TransitionLink } from "@/components/transition-link";
import { AnimeCard } from "@/components/ui/anime-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shelf } from "@/components/ui/shelf";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { useLibrary } from "@/hooks/use-library";
import { mediaKey } from "@/lib/media";
import { useAvatarUpload, useBannerUpload } from "@/hooks/use-file-upload";
import { useImageUploadFallback } from "@/hooks/use-image-upload-fallback";
import { LibraryStorage } from "@/lib/library-storage";

const EMOJI_AVATARS = ["🧙‍♂️", "🧙‍♀️", "🦸‍♂️", "🦸‍♀️", "🥷", "👺", "🤖", "👽", "🧚‍♀️", "🧝‍♂️", "🧞‍♀️", "🧛‍♂️"];
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 5;

export default function Profile() {
  const { user } = useAuth();
  const library = useLibrary();
  const [editing, setEditing] = useState(false);
  const stats = useMemo(() => LibraryStorage.getLibraryStats(library), [library]);
  const recent = useMemo(
    () => [...library].sort((a, b) => b.dateUpdated.localeCompare(a.dateUpdated)).slice(0, 16),
    [library],
  );

  if (!user) return null;
  const name = user.displayName || user.username;

  return (
    <div className="pb-16 pt-nav">
      <div className="page">
        {/* Banner + identity */}
        <section className="relative mt-4 overflow-hidden rounded-[1.75rem] bg-background-secondary shadow-float">
          <div className="relative h-40 sm:h-56">
            {user.banner ? (
              <img src={user.banner} alt="" className="h-full w-full object-cover" />
            ) : (
              <div
                aria-hidden="true"
                className="h-full w-full bg-[radial-gradient(120%_140%_at_0%_0%,hsl(var(--primary)/0.65),transparent_60%),radial-gradient(120%_140%_at_100%_100%,hsl(var(--secondary)/0.45),transparent_55%)]"
              />
            )}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-background-secondary via-transparent to-transparent" />
          </div>

          <div className="relative -mt-14 flex flex-col gap-5 px-5 pb-6 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8">
            <div className="flex items-end gap-4 sm:gap-5">
              <RobustAvatar
                src={user.avatar}
                fallback={getInitials(name)}
                alt={name}
                className="h-24 w-24 shrink-0 text-3xl ring-4 ring-background-secondary sm:h-28 sm:w-28"
              />
              <div className="min-w-0 pb-1">
                <h1 className="type-title-1 line-clamp-1 text-foreground">{name}</h1>
                <p className="type-subhead text-foreground-secondary">@{user.username}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Edit Profile
              </Button>
              <Button asChild variant="secondary" size="icon" aria-label="Settings">
                <TransitionLink to="/settings" vt="swap">
                  <SettingsIcon />
                </TransitionLink>
              </Button>
            </div>
          </div>
          {user.bio && (
            <p className="type-body -mt-2 max-w-2xl px-5 pb-7 text-foreground-secondary sm:px-8">{user.bio}</p>
          )}
        </section>

        <dl className="mt-6 grid grid-cols-3 gap-3 sm:max-w-2xl sm:gap-4">
          <Tile label="In Library" value={stats.total.toLocaleString()} />
          <Tile label="Completed" value={stats.completed.toLocaleString()} />
          <Tile label="Avg. Rating" value={stats.averageRating ? stats.averageRating.toFixed(1) : "—"} />
        </dl>
      </div>

      {recent.length > 0 ? (
        <Shelf title="Recently Updated" href="/library" linkLabel="Library" className="mt-4">
          {recent.map((item) => (
            <AnimeCard key={mediaKey(item)} anime={item} />
          ))}
        </Shelf>
      ) : (
        <div className="page mt-10">
          <div className="surface flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="type-headline text-foreground">Start Your Library</h2>
              <p className="type-subhead mt-1 text-foreground-secondary">
                Titles you add and rate will appear on your profile.
              </p>
            </div>
            <Button asChild>
              <TransitionLink to="/" vt="tab">
                Discover Titles
              </TransitionLink>
            </Button>
          </div>
        </div>
      )}

      <EditProfileSheet open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface px-4 py-3.5">
      <dt className="type-caption font-medium text-foreground-secondary">{label}</dt>
      <dd className="type-title-1 tabular mt-1 text-foreground">{value}</dd>
    </div>
  );
}

/* ──────────────────────────── Edit sheet ──────────────────────────── */

function EditProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateProfile } = useAuth();
  const avatarUpload = useAvatarUpload();
  const bannerUpload = useBannerUpload();
  const fallback = useImageUploadFallback();
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"avatar" | "banner" | null>(null);
  const [form, setForm] = useState({ displayName: "", bio: "" });
  const [seeded, setSeeded] = useState(false);

  // Seed the form each time the sheet opens
  if (open && !seeded && user) {
    setForm({ displayName: user.displayName || user.username, bio: user.bio || "" });
    setSeeded(true);
  }
  if (!open && seeded) setSeeded(false);
  if (!user) return null;

  const upload = async (kind: "avatar" | "banner", file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      toast.error("Choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Images must be smaller than ${MAX_MB} MB.`);
      return;
    }
    setUploading(kind);
    try {
      const uploader = kind === "avatar" ? avatarUpload : bannerUpload;
      let result = await uploader.uploadFile(file, `${kind}-${user.id}`);
      // Without a storage bucket, keep the image inline instead
      if (result.error && /bucket|storage/i.test(result.error)) {
        result = await fallback.convertToBase64(file);
      }
      if (!result.url) throw new Error(result.error ?? "Upload failed");
      await updateProfile(kind === "avatar" ? { avatar: result.url } : { banner: result.url });
      toast.success(kind === "avatar" ? "Photo updated" : "Banner updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't upload that image.");
    } finally {
      setUploading(null);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await updateProfile({ displayName: form.displayName.trim() || user.username, bio: form.bio.trim() });
      toast.success("Profile saved");
      onClose();
    } catch {
      toast.error("Couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const name = user.displayName || user.username;

  return (
    <CustomModal isOpen={open} onClose={onClose} ariaLabel="Edit profile">
      <div className="px-5 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onClose} className="-ml-2">
            Cancel
          </Button>
          <h2 className="type-headline text-foreground">Edit Profile</h2>
          <Button size="sm" onClick={save} disabled={saving} className="-mr-1">
            {saving ? "Saving…" : "Done"}
          </Button>
        </div>

        <div className="mt-6 flex flex-col items-center">
          <RobustAvatar src={user.avatar} fallback={getInitials(name)} alt={name} className="h-24 w-24 text-3xl" />
          <div className="mt-3 flex gap-2">
            <Button variant="tinted" size="sm" onClick={() => avatarInput.current?.click()} disabled={!!uploading}>
              <Camera />
              {uploading === "avatar" ? "Uploading…" : "Choose Photo"}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => bannerInput.current?.click()} disabled={!!uploading}>
              <ImagePlus />
              {uploading === "banner" ? "Uploading…" : "Banner"}
            </Button>
          </div>
          <input
            ref={avatarInput}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              void upload("avatar", e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <input
            ref={bannerInput}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              void upload("banner", e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <fieldset className="mt-5">
          <legend className="type-footnote mb-2 font-medium text-foreground-secondary">Or pick a character</legend>
          <div className="grid grid-cols-6 gap-2">
            {EMOJI_AVATARS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`Use ${emoji} as your avatar`}
                aria-pressed={user.avatar === emoji}
                onClick={async () => {
                  try {
                    await updateProfile({ avatar: emoji });
                  } catch {
                    toast.error("Couldn't update your avatar.");
                  }
                }}
                className="pressable flex aspect-square items-center justify-center rounded-xl bg-white/[0.06] text-2xl transition-colors hover:bg-white/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-primary/25 aria-pressed:ring-2 aria-pressed:ring-primary"
              >
                {emoji}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="profile-name" className="type-footnote mb-1.5 block font-medium text-foreground-secondary">
              Display Name
            </label>
            <Input
              id="profile-name"
              value={form.displayName}
              maxLength={40}
              onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="profile-bio" className="type-footnote mb-1.5 flex justify-between font-medium text-foreground-secondary">
              Bio
              <span className="tabular text-foreground-tertiary">{form.bio.length}/160</span>
            </label>
            <Textarea
              id="profile-bio"
              rows={3}
              maxLength={160}
              value={form.bio}
              placeholder="What are you watching?"
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            />
          </div>
        </div>
      </div>
    </CustomModal>
  );
}
