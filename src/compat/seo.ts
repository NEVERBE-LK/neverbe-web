import { useEffect } from "react";
import { DEFAULT_OG_IMAGE } from "@/utils/routeSeo";
import { SITE_URL } from "@/utils/seo";

export interface DocumentHeadOptions {
  title?: string;
  description?: string;
  canonical?: string;
  noindex?: boolean;
  nofollow?: boolean;
  ogType?: "website" | "product";
  ogUrl?: string;
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  skip?: boolean;
}

function setMetaByName(name: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.name = name;
    document.head.appendChild(el);
  }
  el.content = content;
}

function setMetaByProperty(property: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("property", property);
    document.head.appendChild(el);
  }
  el.content = content;
}

export function useDocumentHead({
  title,
  description,
  canonical,
  noindex = false,
  nofollow = false,
  ogType = "website",
  ogUrl,
  ogImage,
  twitterTitle,
  twitterDescription,
  twitterImage,
  skip = false,
}: DocumentHeadOptions) {
  useEffect(() => {
    if (skip) return;

    const previewHost =
      typeof window !== "undefined" &&
      window.location.hostname.includes("dev.neverbe");

    if (title) {
      document.title = title;
      setMetaByProperty("og:title", title);
      setMetaByName("twitter:title", twitterTitle || title);
    }

    if (description) {
      setMetaByName("description", description);
      setMetaByProperty("og:description", description);
      setMetaByName("twitter:description", twitterDescription || description);
    }

    const robotsValue =
      previewHost || (noindex && nofollow)
        ? "noindex, nofollow"
        : noindex
          ? "noindex, follow"
          : "index, follow";
    setMetaByName("robots", robotsValue);

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      if (!canonicalLink) {
        canonicalLink = document.createElement("link");
        canonicalLink.rel = "canonical";
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.href = canonical;
    } else if (canonicalLink) {
      canonicalLink.remove();
    }

    setMetaByProperty("og:type", ogType);
    setMetaByProperty("og:url", ogUrl || canonical || SITE_URL);

    const resolvedImage = ogImage || DEFAULT_OG_IMAGE;
    setMetaByProperty("og:image", resolvedImage);
    setMetaByName("twitter:image", twitterImage || resolvedImage);

    // Clear initial edge-injected route JSON-LD once client route mounts its live schema
    document
      .querySelectorAll('script[data-edge-route-jsonld="true"]')
      .forEach((node) => node.remove());
  }, [
    title,
    description,
    canonical,
    noindex,
    nofollow,
    ogType,
    ogUrl,
    ogImage,
    twitterTitle,
    twitterDescription,
    twitterImage,
    skip,
  ]);
}
