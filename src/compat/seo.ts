import { useEffect } from "react";

export interface DocumentHeadOptions {
  title?: string;
  description?: string;
  canonical?: string;
  noindex?: boolean;
}

function setMetaTag(name: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.name = name;
    document.head.appendChild(el);
  }
  el.content = content;
}

export function useDocumentHead({
  title,
  description,
  canonical,
  noindex,
}: DocumentHeadOptions) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }
    if (description) {
      setMetaTag("description", description);
    }
    if (typeof noindex === "boolean") {
      setMetaTag("robots", noindex ? "noindex, nofollow" : "index, follow");
    }
    if (canonical) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.appendChild(link);
      }
      link.href = canonical;
    }
  }, [title, description, canonical, noindex]);
}
