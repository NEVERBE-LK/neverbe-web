import React, { Suspense, useEffect, useState } from "react";
import CollectionAdvice from "@/components/CollectionAdvice";
import { catalogPageExists, catalogQuery, catalogSearchParams } from "@/utils/catalogQuery";
import { buildBreadcrumbSchema, resolveRouteSeo } from "@/utils/routeSeo";
import { collectionStructuredData } from "@/utils/collectionSeo";
import { getCatalogPage, type CatalogPageData } from "@/actions/catalogPage";
import { serializeJsonLd } from "@/utils/seo";
import Products from "@/app/(site)/collections/products/components/Products";
import ComponentLoader from "@/components/ComponentLoader";
import Link from "@/src/compat/Link";
import { useSearchParams } from "@/src/compat/navigation";
import NotFound from "@/app/not-found";
import { useDocumentHead } from "@/src/compat/seo";

const emptyCatalog: CatalogPageData = {
  products: [],
  total: 0,
  error: false,
};

export default function NewArrivalsPage() {
  const searchParams = useSearchParams();
  const query = catalogQuery(catalogSearchParams(searchParams));

  const [initialData, setInitialData] = useState<CatalogPageData>(emptyCatalog);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useDocumentHead(
    resolveRouteSeo("/collections/new-arrivals", searchParams.toString(), {
      empty: loadedKey === query.key && !initialData.error && initialData.products.length === 0,
    }),
  );

  useEffect(() => {
    let active = true;
    getCatalogPage("/web/products/new", query.key)
      .then((res) => {
        if (!active) return;
        setInitialData(res);
        setLoadedKey(query.key);
      })
      .catch(() => {
        if (!active) return;
        setLoadedKey(query.key);
      });
    return () => {
      active = false;
    };
  }, [query.key]);

  if (loadedKey === query.key && !initialData.error && !catalogPageExists(query, initialData.total)) {
    return <NotFound />;
  }

  const dataList = initialData.products;
  const structuredData = collectionStructuredData({
    name: "New arrivals in Sri Lanka",
    description: "Explore the latest footwear and clothing added to neverbe.",
    path: "/collections/new-arrivals",
    query,
    items: dataList,
  });

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "New Arrivals", path: "/collections/new-arrivals" },
  ]);

  return (
    <div className="w-full min-h-screen bg-void text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />

      <div className="bg-surface border-b border-glass-border py-12 md:py-16">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8">
          <nav className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted mb-3">
            <Link href="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-primary">New Arrivals</span>
          </nav>
          <span className="v2-section-label mb-2">JUST DROPPED</span>
          <h1 className="v2-section-title text-[clamp(2.5rem,6vw,4.5rem)] font-black uppercase tracking-tight text-primary mb-2">
            New Arrivals
          </h1>
          <p className="text-[15px] font-medium text-secondary m-0 max-w-xl">
            Fresh styles just added to the collection.
          </p>
        </div>
      </div>

      <div className="w-full py-4 md:py-8">
        {loadedKey !== query.key ? (
          <ComponentLoader />
        ) : (
          <Suspense fallback={<ComponentLoader />}>
            <Products
              key={query.key}
              items={dataList}
              apiEndpoint="/web/products/new"
              initialData={initialData}
              initialKey={query.key}
            />
          </Suspense>
        )}
      </div>

      <CollectionAdvice collection="new-arrivals" />
    </div>
  );
}
