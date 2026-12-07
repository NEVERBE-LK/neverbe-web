import { resolveRouteSeo } from "@/utils/routeSeo";
import { useDocumentHead } from "@/src/compat/seo";
import { serializeJsonLd } from "@/utils/seo";
import React from "react";
import AboutUsClient from "./components/AboutUsClient";

const AboutUs = () => {
  useDocumentHead(resolveRouteSeo("/aboutUs"));
  /* ✅ Structured Data for AboutPage + Organization */
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        about: { "@id": "https://neverbe.lk/#organization" },
        name: "About neverbe.",
        description:
          "Learn about neverbe., Sri Lanka's trusted destination for premium shoes, clothing & apparel. Discover our mission, vision, and commitment to style, quality, and affordability.",
        url: "https://neverbe.lk/aboutUs",
        inLanguage: "en-LK",
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <AboutUsClient />
    </>
  );
};

export default AboutUs;
