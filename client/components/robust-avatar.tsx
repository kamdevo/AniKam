import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface RobustAvatarProps {
  src?: string | null;
  fallback: string;
  alt?: string;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
}

const sizeClasses = {
  xs: "h-[22px] w-[22px] text-[0.5625rem]",
  sm: "h-8 w-8 text-[0.75rem]",
  md: "h-9 w-9 text-[0.8125rem]",
  lg: "h-24 w-24 text-[1.75rem]",
};

/** Avatar that prefers a remote image, then an emoji, then initials. */
export function RobustAvatar({
  src,
  fallback,
  alt = "Avatar",
  className = "",
  size = "md",
}: RobustAvatarProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  const isUrl = !!src && /^(https?:|data:)/.test(src.trim());
  const showImage = isUrl && !imageError;
  const isEmoji = !!src && !isUrl && src.trim() !== "";

  return (
    <Avatar className={cn(sizeClasses[size], "ring-1 ring-white/10", className)}>
      {showImage && (
        <AvatarImage
          src={src!}
          alt={alt}
          className="object-cover"
          onError={() => setImageError(true)}
          referrerPolicy="no-referrer"
        />
      )}
      <AvatarFallback
        className={cn(
          "font-semibold text-white",
          isEmoji ? "bg-white/[0.1]" : "bg-gradient-to-br from-primary to-[hsl(280_80%_55%)]",
        )}
      >
        <span className={cn(isEmoji && "text-[1.25em] leading-none")}>
          {isEmoji ? src : fallback}
        </span>
      </AvatarFallback>
    </Avatar>
  );
}

export function getInitials(name: string): string {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}
