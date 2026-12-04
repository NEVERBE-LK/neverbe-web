import React from "react";
import { Link as RouterLink, type LinkProps as RouterLinkProps } from "react-router-dom";

export type HrefObject = {
  pathname?: string;
  query?: Record<string, string | number | boolean | undefined>;
  hash?: string;
};

export interface CompatLinkProps extends Omit<RouterLinkProps, "to" | "prefetch"> {
  href: string | HrefObject;
  prefetch?: boolean;
  scroll?: boolean;
  passHref?: boolean;
}

function formatHref(href: string | HrefObject): string {
  if (typeof href === "string") return href;
  const pathname = href.pathname || "/";
  const params = new URLSearchParams();
  if (href.query) {
    for (const [k, v] of Object.entries(href.query)) {
      if (v !== undefined) params.set(k, String(v));
    }
  }
  const qs = params.toString();
  const hash = href.hash ? (href.hash.startsWith("#") ? href.hash : `#${href.hash}`) : "";
  return `${pathname}${qs ? `?${qs}` : ""}${hash}`;
}

export default function Link({
  href,
  prefetch: _prefetch,
  scroll: _scroll,
  passHref: _passHref,
  children,
  ...rest
}: CompatLinkProps) {
  const target = formatHref(href);
  const isExternal =
    target.startsWith("http://") ||
    target.startsWith("https://") ||
    target.startsWith("mailto:") ||
    target.startsWith("tel:") ||
    target.startsWith("#");

  if (isExternal) {
    return (
      <a href={target} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  }

  return (
    <RouterLink to={target} {...rest}>
      {children}
    </RouterLink>
  );
}
