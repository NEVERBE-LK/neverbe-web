import React, { Suspense, useEffect, useState } from "react";
import CollectionAdvice from "@/components/CollectionAdvice";
import { catalogPageExists, catalogQuery, catalogSearchParams } from "@/utils/catalogQuery";
import { buildBreadcrumbSchema, resolveRouteSeo } from "@/utils/routeSeo";
import { collectionStructuredData } from "@/utils/collectionSeo";
import { getCatalogPage, type CatalogPageData } from "@/actions/catalogPage";
import { serializeJsonLd } from "@/utils/seo";
import { getActivePromotions, getActiveCoupons } from "@/actions/promotionAction";
import CouponCard from "./components/CouponCard";
import Products from "../products/components/Products";
import CampaignCarousel from "./components/CampaignCarousel";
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

export default function OffersPage() {
  const searchParams = useSearchParams();
  const query = catalogQuery(catalogSearchParams(searchParams));

  const [promotions, setPromotions] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [initialData, setInitialData] = useState<CatalogPageData>(emptyCatalog);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useDocumentHead(
    resolveRouteSeo("/collections/offers", searchParams.toString()),
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      getActivePromotions().catch(() => []),
      getActiveCoupons().catch(() => []),
      getCatalogPage("/web/products/deals", query.key).catch(() => emptyCatalog),
    ]).then(([promos, cpns, deals]) => {
      if (!active) return;
      setPromotions(promos);
      setCoupons(cpns);
      setInitialData(deals);
      setLoadedKey(query.key);
    });
    return () => {
      active = false;
    };
  }, [query.key]);

  if (loadedKey === query.key && !initialData.error && !catalogPageExists(query, initialData.total)) {
    return <NotFound />;
  }

  const bannerPromotions = promotions.filter((p: any) => p.bannerUrl && p.isActive);
  const dealsList = initialData.products;
  const offersSchema = collectionStructuredData({
    name: "Offers & deals in Sri Lanka",
    description: "Browse current product markdowns, promotions and coupons at neverbe.",
    path: "/collections/offers",
    query,
    items: dealsList,
  });

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Offers & Deals", path: "/collections/offers" },
  ]);

  return (
    <div className="w-full min-h-screen bg-void text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(offersSchema) }}
      />

      <div className="bg-surface border-b border-glass-border py-12 md:py-16">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8">
          <nav className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted mb-3">
            <Link href="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-primary">Offers</span>
          </nav>
          <span className="v2-section-label mb-2">LIMITED TIME DEALS</span>
          <h1 className="v2-section-title text-[clamp(2.5rem,6vw,4.5rem)] font-black uppercase tracking-tight text-primary mb-2">
            Offers &amp; Promotions
          </h1>
          <p className="text-[15px] font-medium text-secondary m-0 max-w-xl">
            Exclusive discounts, active coupons &amp; markdown deals on shoes,
            clothing and accessories.
          </p>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-8 md:py-12 space-y-12">
        <section>
          <CampaignCarousel promotions={bannerPromotions} />
        </section>

        {promotions.length > 0 && (
          <section>
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-primary mb-6">
              Active Campaigns
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {promotions.map((promo: any) => (
                <div
                  key={promo.id}
                  className="v2-glass p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border border-warning text-warning inline-block mb-3">
                      {promo.type}
                    </span>
                    <h3 className="font-display font-bold text-xl uppercase text-primary mb-2">
                      {promo.name}
                    </h3>
                    <p className="text-xs text-secondary leading-relaxed m-0 line-clamp-3">
                      {promo.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-glass-border flex justify-between items-center">
                    <span className="text-[11px] font-extrabold text-warning uppercase tracking-wider">
                      Auto-applied at checkout
                    </span>
                    <Link
                      href="/collections/products"
                      className="text-[11px] font-extrabold text-primary hover:text-accent uppercase tracking-wider transition-colors"
                    >
                      Shop Eligible Items →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {coupons.length > 0 && (
          <section>
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-primary mb-6">
              Available Coupons
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {coupons.map((coupon: any) => (
                <CouponCard key={coupon.id} coupon={coupon} />
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 md:gap-4 mb-4 md:mb-6">
            <div>
              <h2 className="font-display font-black text-2xl uppercase tracking-tight text-primary mb-1">
                Markdown Deals
              </h2>
              <p className="text-xs text-secondary m-0">
                Best prices on premium products.
              </p>
            </div>
            <Link
              href="/collections/combos"
              className="text-xs font-extrabold text-accent uppercase tracking-wider hover:underline"
            >
              View Bundle Deals →
            </Link>
          </div>
          {loadedKey !== query.key ? (
            <ComponentLoader />
          ) : (
            <Suspense fallback={<ComponentLoader />}>
              <Products
                key={query.key}
                items={dealsList}
                apiEndpoint="/web/products/deals"
                initialData={initialData}
                initialKey={query.key}
                embedded
              />
            </Suspense>
          )}
        </section>
      </div>

      <CollectionAdvice collection="offers" />
    </div>
  );
}
