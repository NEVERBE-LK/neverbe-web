import { resolveRouteSeo } from "@/utils/routeSeo";
import { useDocumentHead } from "@/src/compat/seo";
import { serializeJsonLd } from "@/utils/seo";
import TermsClient from "./components/TermsClient";

const Page = () => {
  useDocumentHead(resolveRouteSeo("/policies/terms-conditions"));
  /* ✅ Structured Data for Google Rich Results */
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      publisher: { "@id": "https://neverbe.lk/#organization" },
      name: "Terms & Conditions",
      description:
        "neverbe. Terms & Conditions outlining the rules and guidelines for using our website and purchasing our products.",
      url: "https://neverbe.lk/policies/terms-conditions",
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <TermsClient />
    </>
  );
};

export default Page;
