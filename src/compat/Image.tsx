import React from "react";

export interface CompatImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string | { src: string };
  alt: string;
  width?: number | string;
  height?: number | string;
  fill?: boolean;
  priority?: boolean;
  preload?: boolean;
  quality?: number;
  unoptimized?: boolean;
  placeholder?: "blur" | "empty";
  blurDataURL?: string;
  loader?: unknown;
}

export default function Image({
  src,
  alt,
  width,
  height,
  fill,
  priority,
  preload,
  quality: _quality,
  unoptimized: _unoptimized,
  placeholder: _placeholder,
  blurDataURL: _blurDataURL,
  loader: _loader,
  style,
  loading,
  ...rest
}: CompatImageProps) {
  const resolvedSrc = typeof src === "string" ? src : src?.src || "";
  const fillStyle: React.CSSProperties | undefined = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        ...style,
      }
    : style;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={loading ?? (priority || preload ? "eager" : "lazy")}
      fetchPriority={priority || preload ? "high" : undefined}
      style={fillStyle}
      {...rest}
    />
  );
}
