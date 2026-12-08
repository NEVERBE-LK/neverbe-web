import React, { Suspense, useEffect, useState } from "react";
import CollectionAdvice from "@/components/CollectionAdvice";
import ShopByCategory from "@/components/ShopByCategory";
import { catalogPageExists, catalogQuery, catalogSearchParams } from "@/utils/catalogQuery";
import { buildBreadcrumbSchema, resolveRouteSeo } from "@/utils/routeSeo";
import { collectionStructuredData } from "@/utils/collectionSeo";
import { getCatalogPage, type CatalogPageData } from "@/actions/catalogPage";
import { serializeJsonLd } from "@/utils/seo";
import Products from "@/app/(site)/collections/products/components/Products";
import ComponentLoader from "@/components/ComponentLoader";
import Link from "@/src/compat/Link";
import { useSearchParams } from "@/src/compat/navigation";
import { useDocumentHead } from "@/src/compat/seo";
import NotFound from "@/app/not-found";

const emptyCatalog: CatalogPageData = {
  products: [],
  total: 0,
  error: false,
};

export default function ProductsPage() {
  const searchParams = useSearchParams();
  const query = catalogQuery(catalogSearchParams(searchParams));

  const [initialData, setInitialData] = useState<CatalogPageData>(emptyCatalog);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useDocumentHead(
    resolveRouteSeo("/collections/products", searchParams.toString(), {
      empty: loadedKey === query.key && !initialData.error && initialData.products.length === 0,
    }),
  );

  useEffect(() => {
    let active = true;
    getCatalogPage("/web/products", query.key)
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

  const productList = initialData.products;
  const productListingSchema = collectionStructuredData({
    name: "Shop shoes and clothing online in Sri Lanka",
    description:
      "Browse sneakers, casual and formal shoes, slides, everyday clothing and accessories. Compare styles, sizes and prices in LKR.",
    path: "/collections/products",
    query,
    items: productList,
  });

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Shoes & Clothing", path: "/collections/products" },
  ]);

  return (
    <div className="w-full min-h-screen bg-void text-primary transition-colors duration-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(productListingSchema),
        }}
      />

      {/* Page Header Hero */}
      <div className="relative w-full py-12 md:py-16 border-b border-glass-border overflow-hidden bg-surface">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,color-mix(in srgb, var(--color-accent) 8.0%, transparent),transparent_70%)]" />

        <div className="relative max-w-[1400px] mx-auto px-4 md:px-8">
          <nav className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-muted mb-4">
            <Link href="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-primary">All Products</span>
          </nav>

          <span className="v2-section-label mb-2">Shop Online</span>
          <h1 className="v2-section-title text-[clamp(2.5rem,6vw,4.5rem)] font-black uppercase tracking-tight text-primary mb-3">
            Shoes &amp; Clothing
          </h1>
          <p className="text-[15px] font-medium text-secondary max-w-xl">
            Sneakers, casual and formal shoes, slides, everyday clothing &amp;
            accessories delivered island-wide.
          </p>
        </div>
      </div>

      <ShopByCategory />

      {/* Product Grid & Filter Layout */}
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-10 md:py-16">
        {loadedKey !== query.key ? (
          <ComponentLoader />
        ) : (
          <Suspense fallback={<ComponentLoader />}>
            <Products
              key={query.key}
              items={productList}
              initialData={initialData}
              initialKey={query.key}
              embedded
            />
          </Suspense>
        )}
      </div>

      <CollectionAdvice collection="products" />
    </div>
  );
}
