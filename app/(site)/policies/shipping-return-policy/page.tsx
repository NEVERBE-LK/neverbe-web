import { resolveRouteSeo } from "@/utils/routeSeo";
import { useDocumentHead } from "@/src/compat/seo";
import { serializeJsonLd } from "@/utils/seo";
import ShippingReturnPolicyClient from "./components/ShippingReturnPolicyClient";

const Page = () => {
  useDocumentHead(resolveRouteSeo("/policies/shipping-return-policy"));
  /* ✅ Structured Data for Google Rich Results */
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      publisher: { "@id": "https://neverbe.lk/#organization" },
      name: "Shipping & Return Policy",
      description:
        "neverbe. Shipping & Return Policy outlining how we manage shipping and returns.",
      url: "https://neverbe.lk/policies/shipping-return-policy",
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <ShippingReturnPolicyClient />
    </>
  );
};

export default Page;
