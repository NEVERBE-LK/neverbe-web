import { Suspense, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import CollectionAdvice from "@/components/CollectionAdvice";
import { catalogPageExists, catalogQuery, catalogSearchParams } from "@/utils/catalogQuery";
import { buildBreadcrumbSchema, resolveRouteSeo } from "@/utils/routeSeo";
import { collectionStructuredData } from "@/utils/collectionSeo";
import { getCatalogPage, type CatalogPageData } from "@/actions/catalogPage";
import { serializeJsonLd } from "@/utils/seo";
import { useParams, useSearchParams } from "@/src/compat/navigation";
import Link from "@/src/compat/Link";
import Products from "@/app/(site)/collections/products/components/Products";
import { getCategoryBySlug, CATEGORY_MAPPINGS } from "@/utils/categorySlug";
import ComponentLoader from "@/components/ComponentLoader";
import NotFound from "@/app/not-found";
import { useDocumentHead } from "@/src/compat/seo";

const emptyCatalog: CatalogPageData = {
  products: [],
  total: 0,
  error: false,
};

export default function CategoryPage() {
  const { category = "" } = useParams<{ category: string }>();
  const searchParams = useSearchParams();
  const decodedCategory = decodeURIComponent(category);
  const mapping = getCategoryBySlug(decodedCategory);

  const normalized = decodedCategory.toLowerCase().trim();
  const redirectMatch = !mapping
    ? CATEGORY_MAPPINGS.find(
        (c) =>
          c.label.toLowerCase() === normalized ||
          c.slug.replace(/-/g, " ") === normalized ||
          c.slug === normalized.replace(/\s+/g, "-"),
      )
    : undefined;

  const query = catalogQuery(catalogSearchParams(searchParams), mapping?.label);

  const [initialData, setInitialData] = useState<CatalogPageData>(emptyCatalog);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const isConfirmedEmpty =
    loadedKey === query.key &&
    !initialData.error &&
    initialData.products.length === 0;

  useDocumentHead(
    resolveRouteSeo(
      mapping ? `/collections/${mapping.slug}` : `/collections/${encodeURIComponent(decodedCategory)}`,
      searchParams.toString(),
      { empty: isConfirmedEmpty },
    ),
  );

  useEffect(() => {
    if (!mapping) return;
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
  }, [mapping, query.key]);

  if (redirectMatch) {
    return <Navigate to={`/collections/${redirectMatch.slug}`} replace />;
  }

  if (!mapping) {
    return <NotFound />;
  }

  if (loadedKey === query.key && !initialData.error && !catalogPageExists(query, initialData.total)) {
    return <NotFound />;
  }

  const productList = initialData.products;
  const categorySchema = collectionStructuredData({
    name: `${mapping.h1} in Sri Lanka`,
    description: mapping.description,
    path: `/collections/${mapping.slug}`,
    query,
    items: productList,
    categoryName: mapping.h1,
  });
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Shoes & Clothing", path: "/collections/products" },
    { name: mapping.h1, path: `/collections/${mapping.slug}` },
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
          __html: serializeJsonLd(categorySchema),
        }}
      />

      <div className="relative w-full py-12 md:py-16 border-b border-glass-border overflow-hidden bg-surface">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,color-mix(in srgb, var(--color-accent) 8.0%, transparent),transparent_70%)]" />

        <div className="relative max-w-[1400px] mx-auto px-4 md:px-8">
          <nav className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-muted mb-4">
            <Link href="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/collections/products" className="hover:text-accent transition-colors">
              Products
            </Link>
            <span>/</span>
            <span className="text-primary">{mapping.h1}</span>
          </nav>

          <span className="v2-section-label mb-2">Shop online in Sri Lanka</span>
          <h1 className="v2-section-title text-[clamp(2.5rem,6vw,4.5rem)] font-black uppercase tracking-tight text-primary mb-3">
            {mapping.h1}
          </h1>
          <p className="text-[15px] font-medium text-secondary max-w-xl">
            {mapping.subtitle}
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
              items={productList}
              defaultCategory={mapping.label}
              initialData={initialData}
              initialKey={query.key}
            />
          </Suspense>
        )}
      </div>

      <CollectionAdvice collection={mapping.slug} />
    </div>
  );
}
