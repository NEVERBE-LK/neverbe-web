import { resolveRouteSeo } from "@/utils/routeSeo";
import { useDocumentHead } from "@/src/compat/seo";
import { serializeJsonLd } from "@/utils/seo";
import PrivacyPolicyClient from "./components/PrivacyPolicyClient";

const Page = () => {
  useDocumentHead(resolveRouteSeo("/policies/privacy-policy"));
  /* ✅ Structured Data: WebPage + Organization */
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      publisher: { "@id": "https://neverbe.lk/#organization" },
      name: "Privacy Policy",
      description:
        "neverbe. Privacy Policy outlining how we collect, use, and protect your data.",
      url: "https://neverbe.lk/policies/privacy-policy",
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <PrivacyPolicyClient />
    </>
  );
};

export default Page;
