import { useEffect, useLayoutEffect, useState } from "react";
import { resolveComboRouteSeo } from "@/utils/routeSeo";
import { absoluteUrl, plainDescription, serializeJsonLd } from "@/utils/seo";
import { scrollToTopInstant, useParams } from "@/src/compat/navigation";
import { getComboById } from "@/actions/promotionAction";
import ComboHero from "./components/ComboHero";
import Breadcrumbs from "@/components/Breadcrumbs";
import ComponentLoader from "@/components/ComponentLoader";
import NotFound from "@/app/not-found";
import { useDocumentHead } from "@/src/compat/seo";

const getAbsoluteUrl = (url?: string) => {
  if (!url) return "https://neverbe.lk/offers-og.png";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `https://neverbe.lk${url.startsWith("/") ? "" : "/"}${url}`;
};

export default function ComboDetailPage() {
  const { comboId = "" } = useParams<{ comboId: string }>();
  const [combo, setCombo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getComboById(comboId)
      .then((res) => {
        if (!active) return;
        setCombo(res);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        if (!active) return;
        setCombo(null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [comboId]);

  useLayoutEffect(() => {
    if (!loading && !window.location.hash) {
      scrollToTopInstant();
    }
  }, [comboId, loading]);

  useDocumentHead(
    combo
      ? resolveComboRouteSeo(combo)
      : {
          skip: loading,
          title: "Bundle Deal Not Found | neverbe.",
          noindex: true,
          nofollow: true,
        },
  );

  if (loading) {
    return <ComponentLoader fullScreen />;
  }

  if (!combo) return <NotFound />;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: combo.name,
    url: absoluteUrl(`/collections/combos/${encodeURIComponent(combo.id)}`),
    description: plainDescription(combo.description || combo.name),
    image: getAbsoluteUrl(combo.thumbnail?.url),
    ...(Number.isFinite(combo.comboPrice) && combo.comboPrice > 0
      ? {
          offers: {
            "@type": "Offer",
            price: Number(combo.comboPrice).toFixed(2),
            priceCurrency: "LKR",
            availability: "https://schema.org/InStock",
            url: absoluteUrl(`/collections/combos/${encodeURIComponent(combo.id)}`),
          },
        }
      : {}),
  };

  const breadcrumbItems = [
    { label: "Combos", href: "/collections/combos" },
    { label: combo.name },
  ];

  return (
    <div className="w-full relative bg-void text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />

      <div className="w-full bg-surface border-b border-glass-border py-3.5">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 md:px-8 pt-6 pb-16">
        <ComboHero combo={combo} />
      </div>
    </div>
  );
}
