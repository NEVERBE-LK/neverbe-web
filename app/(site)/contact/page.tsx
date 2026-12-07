import { resolveRouteSeo } from "@/utils/routeSeo";
import { useDocumentHead } from "@/src/compat/seo";
import { serializeJsonLd } from "@/utils/seo";
import React from "react";
import ContactDetailsSection from "@/app/(site)/contact/components/ContactDetailsSection";
import SocialMediaSection from "@/app/(site)/contact/components/SocialMediaSection";
import MapSection from "@/app/(site)/contact/components/MapSection";

const ContactPage = () => {
  useDocumentHead(resolveRouteSeo("/contact"));
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://neverbe.lk",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Contact",
          item: "https://neverbe.lk/contact",
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: "Contact neverbe.",
      url: "https://neverbe.lk/contact",
      about: { "@id": "https://neverbe.lk/#organization" },
    },
  ];

  return (
    <div className="min-h-screen py-12 md:py-16 flex flex-col items-center px-4 sm:px-6 lg:px-12 bg-void text-primary">
      {/* Structured Data JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />

      {/* --- Header Section --- */}
      <header className="text-center mb-12 max-w-2xl mx-auto">
        <span className="v2-section-label mb-2">WE ARE HERE FOR YOU</span>
        <h1 className="v2-section-title text-[clamp(2.5rem,6vw,4.5rem)] font-black uppercase tracking-tight text-primary m-0 leading-none">
          Contact Us
        </h1>
        <p className="text-xs sm:text-sm font-medium text-secondary mt-4 m-0">
          Whether you have a question about sizing, delivery, or feedback
          — we&apos;re ready to assist.
        </p>
      </header>

      {/* --- Main Content Section --- */}
      <div className="w-full max-w-6xl space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <ContactDetailsSection />
          <SocialMediaSection />
        </div>

        <MapSection />
      </div>
    </div>
  );
};

export default ContactPage;
