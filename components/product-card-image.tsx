"use client";

import { useState } from "react";
import { catalogThumbnailUrl } from "@/lib/catalog";

export function ProductCardImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [useOriginal, setUseOriginal] = useState(false);
  const thumbnail = catalogThumbnailUrl(src);
  const imageSrc = useOriginal || thumbnail === src ? src : thumbnail;

  return <img
    loading="lazy"
    decoding="async"
    src={imageSrc}
    onError={() => {
      if (!useOriginal && thumbnail !== src) setUseOriginal(true);
    }}
    alt={alt}
    className={className}
  />;
}
