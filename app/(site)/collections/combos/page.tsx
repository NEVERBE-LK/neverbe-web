import { useEffect, useState } from "react";
import CollectionAdvice from "@/components/CollectionAdvice";
import { catalogQuery, catalogSearchParams } from "@/utils/catalogQuery";
import { collectionStructuredData } from "@/utils/collectionSeo";
import { serializeJsonLd } from "@/utils/seo";
import { getPaginatedCombos } from "@/actions/promotionAction";
import Link from "@/src/compat/Link";
import { useSearchParams } from "@/src/compat/navigation";
import CombosGrid from "./components/CombosGrid";
import EmptyState from "@/components/EmptyState";
import ComponentLoader from "@/components/ComponentLoader";
import { useDocumentHead } from "@/src/compat/seo";

export default function CombosPage() {
  const searchParams = useSearchParams();
  const query = catalogQuery({ page: catalogSearchParams(searchParams).page });
  const page = query.page;
  const pageSize = query.size;

  useDocumentHead({
    title: "Bundle Deals & Combos | Shoes & Clothing Offers | neverbe.",
    description:
      "Browse current bundle deals on sneakers, clothing and apparel at neverbe. Sri Lanka.",
  });

  const [combos, setCombos] = useState<any[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPaginatedCombos({ page, pageSize })
      .then((data) => {
        if (!active) return;
        const list = data.combos || data.dataList || [];
        const total = data.total || 0;
        setCombos(list);
        setTotalPages(data.totalPages || Math.ceil(total / pageSize));
        setLoading(false);
      })
      .catch((e) => {
        console.error("Error fetching combos:", e);
        if (!active) return;
        setCombos([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, pageSize]);

  const combosSchema = collectionStructuredData({
    name: "Bundle deals in Sri Lanka",
    description: "Browse current neverbe. bundle offers and their included items.",
    path: "/collections/combos",
    query,
    items: combos,
  });

  return (
    <main className="commerce-legacy w-full min-h-screen bg-surface">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(combosSchema) }}
      />

      <div className="bg-surface border-b border-glass-border pt-28 pb-10 md:pt-36 md:pb-14">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8">
          <nav className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted mb-3">
            <Link href="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-primary">Bundle Deals</span>
          </nav>
          <span className="v2-section-label mb-2">BUNDLE &amp; SAVE</span>
          <h1 className="v2-section-title text-[clamp(2.5rem,6vw,4.5rem)] font-black uppercase tracking-tight text-primary mb-2">
            Bundle Deals
          </h1>
          <p className="text-[15px] font-medium text-secondary m-0 max-w-xl">
            Explore current bundle offers and check what is included before
            choosing your options.
          </p>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-10 md:py-16">
        {loading ? (
          <ComponentLoader />
        ) : combos.length > 0 ? (
          <CombosGrid combos={combos} currentPage={page} totalPages={totalPages} />
        ) : (
          <div className="pt-20">
            <EmptyState
              heading="No bundle deals active right now."
              subHeading="Check back later for new combo offers."
            />
          </div>
        )}
      </div>

      <CollectionAdvice collection="combos" />
    </main>
  );
}
