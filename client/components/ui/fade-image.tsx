import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface FadeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

/** Image that fades in once decoded instead of popping in half-painted. */
export function FadeImage({
  className,
  fallbackSrc = "/placeholder.svg",
  onLoad,
  onError,
  src,
  ...props
}: FadeImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Cached images can finish before React attaches onLoad
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
    else setLoaded(false);
  }, [src]);

  return (
    <img
      ref={ref}
      src={src}
      data-loaded={loaded}
      decoding="async"
      className={cn("img-fade", className)}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        const img = e.currentTarget;
        if (fallbackSrc && !img.src.endsWith(fallbackSrc)) img.src = fallbackSrc;
        setLoaded(true);
        onError?.(e);
      }}
      {...props}
    />
  );
}
