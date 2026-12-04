import { useEffect, useState } from "react";
import { serializeJsonLd } from "@/utils/seo";
import axiosInstance from "@/actions/axiosInstance";
import SearchPageClient from "./SearchPageClient";
import { Product } from "@/interfaces/Product";
import { useSearchParams } from "@/src/compat/navigation";
import { useDocumentHead } from "@/src/compat/seo";
import { getEnvVar } from "@/src/compat/env";

const WEB_BASE_URL = getEnvVar("NEXT_PUBLIC_WEB_BASE_URL", "https://neverbe.lk");

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const [products, setProducts] = useState<Product[]>([]);

  useDocumentHead({
    title: query ? `Search results for "${query}" | Neverbe` : "Search | Neverbe",
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setProducts([]);
      return;
    }

    axiosInstance
      .get("/web/products/search", {
        params: { q: trimmed, hitsPerPage: 12 },
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.hits || []);
      })
      .catch((error) => {
        console.error("[SearchPage] Backend Search failed:", error);
      });

    return () => {
      active = false;
    };
  }, [query]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${WEB_BASE_URL}/collections/products/${product.id}`,
      name: product.name,
      image: product.thumbnail?.url,
    })),
  };

  return (
    <>
      <script
        id="search-json-ld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SearchPageClient query={query} products={products} />
    </>
  );
}
