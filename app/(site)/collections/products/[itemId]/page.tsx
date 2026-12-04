import { useEffect, useState } from "react";
import {
  absoluteUrl,
  productSearchName,
  productSearchDescription,
  productStructuredData,
  serializeJsonLd,
} from "@/utils/seo";
import { categoryLabelToSlug, getCategoryBySlug } from "@/utils/categorySlug";
import ProductHero from "@/app/(site)/collections/products/[itemId]/components/ProductHero";
import SimilarProducts from "@/app/(site)/collections/products/[itemId]/components/SimilarProducts";
import { useParams } from "@/src/compat/navigation";
import { getProductById, getSimilarItems } from "@/actions/productAction";
import { Product } from "@/interfaces/Product";
import ProductFAQ from "./components/ProductFAQ";
import RecentlyViewedTracker from "./components/RecentlyViewedTracker";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductReviews from "./components/ProductReviews";
import ComponentLoader from "@/components/ComponentLoader";
import NotFound from "@/app/not-found";
import { useDocumentHead } from "@/src/compat/seo";

export default function ProductDetailPage() {
  const { itemId = "" } = useParams<{ itemId: string }>();
  const [item, setItem] = useState<Product | null>(null);
  const [similarItems, setSimilarItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getProductById(itemId).catch(() => null),
      getSimilarItems(itemId).catch(() => []),
    ]).then(([prod, similar]) => {
      if (!active) return;
      setItem(prod);
      setSimilarItems(similar || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [itemId]);

  useDocumentHead({
    title: item ? `${productSearchName(item)} | neverbe.` : "Product | neverbe.",
    description: item ? productSearchDescription(item) : undefined,
    canonical: item
      ? `https://neverbe.lk/collections/products/${encodeURIComponent(item.id)}`
      : undefined,
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-void">
        <ComponentLoader />
      </div>
    );
  }

  if (!item) return <NotFound />;

  const categoryLabel = item.category || "Fashion";
  const categoryMapping = getCategoryBySlug(
    categoryLabelToSlug(item.category || ""),
  );
  const categoryPath = categoryMapping
    ? `/collections/${categoryMapping.slug}`
    : `/collections/products?category=${encodeURIComponent(item.category || "")}`;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://neverbe.lk" },
      { "@type": "ListItem", position: 2, name: "Products", item: "https://neverbe.lk/collections/products" },
      { "@type": "ListItem", position: 3, name: categoryLabel, item: absoluteUrl(categoryPath) },
      {
        "@type": "ListItem",
        position: 4,
        name: item.name,
        item: `https://neverbe.lk/collections/products/${encodeURIComponent(item.id)}`,
      },
    ],
  };

  const productSchema = productStructuredData(item);

  const breadcrumbItems = [
    { label: "Products", href: "/collections/products" },
    { label: item.category || "Footwear", href: categoryPath },
    { label: item.name },
  ];

  return (
    <div className="commerce-product-page flex flex-col w-full relative min-h-screen bg-void text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productSchema) }}
      />
      <div className="w-full bg-surface border-b border-glass-border py-3.5">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>
      <ProductHero item={item} />
      <ProductReviews product={item} />
      <ProductFAQ />
      <SimilarProducts items={similarItems} />
      <RecentlyViewedTracker product={item} />
    </div>
  );
}
