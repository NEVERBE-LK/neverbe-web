import { useEffect, useState } from "react";
import { absoluteUrl, plainDescription, serializeJsonLd } from "@/utils/seo";
import { useParams } from "@/src/compat/navigation";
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

  useDocumentHead({
    title: combo ? `${combo.name} | neverbe.` : "Bundle Deal | neverbe.",
    description: combo ? plainDescription(combo.description || combo.name) : undefined,
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-void">
        <ComponentLoader />
      </div>
    );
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
            price: combo.comboPrice,
            priceCurrency: "LKR",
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
    <main className="commerce-legacy w-full relative bg-void text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />

      <div className="max-w-text mx-auto pt-[100px] md:pt-[140px] px-6 md:px-12 pb-20">
        <div className="pb-4">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
        <ComboHero combo={combo} />
      </div>
    </main>
  );
}
