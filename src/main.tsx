import React, { Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@/app/globals.css";
import "@/app/sportswear.css";
import "@/app/commerce.css";
import { themeCss } from "@/config/theme";
import { BusinessInfo } from "@/config/BusinessInfo";
import { serializeJsonLd } from "@/utils/seo";
import StoreProvider from "@/app/(site)/components/StoreProvider";
import AuthProvider from "@/components/AuthProvider";
import CommerceThemeProvider from "@/components/CommerceThemeProvider";
import { WebVitals } from "@/components/WebVitals";
import AnalyticsTracker from "@/app/(site)/components/AnalyticsTracker";
import App from "./App";

// Inject design-token CSS variables once
if (typeof document !== "undefined" && !document.getElementById("neverbe-theme")) {
  const styleEl = document.createElement("style");
  styleEl.id = "neverbe-theme";
  styleEl.textContent = themeCss;
  document.head.appendChild(styleEl);

  const jsonLdList = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://neverbe.lk/#organization",
      name: "Neverbe",
      url: "https://neverbe.lk",
      logo: "https://neverbe.lk/brand/neverbe-logo-black.svg",
      contactPoint: [
        {
          "@type": "ContactPoint",
          telephone: "+94729249999",
          contactType: "customer service",
          areaServed: "LK",
          availableLanguage: "English",
        },
        {
          "@type": "ContactPoint",
          telephone: "+94705208999",
          contactType: "sales",
          areaServed: "LK",
          availableLanguage: "English",
        },
      ],
      sameAs: [
        "https://www.facebook.com/share/1GaP5gJB2p/",
        "https://www.instagram.com/neverbe.196",
        "https://www.tiktok.com/@neverbe196",
      ],
      address: {
        "@type": "PostalAddress",
        streetAddress: "330/4/10, New Kandy Road",
        addressLocality: "Delgoda",
        addressRegion: "Gampaha",
        addressCountry: "LK",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": "https://neverbe.lk/#website",
      name: "Neverbe",
      alternateName: ["Neverbe", "Neverbe Shoes & Clothing"],
      url: "https://neverbe.lk",
    },
    {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: "Neverbe",
      image: "https://neverbe.lk/main-og.png",
      "@id": "https://neverbe.lk/#store",
      areaServed: { "@type": "Country", name: "Sri Lanka" },
      url: "https://neverbe.lk",
      telephone: "+94729249999",
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        ...BusinessInfo.openingHours,
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: "330/4/10, New Kandy Road",
        addressLocality: "Delgoda",
        addressRegion: "Gampaha",
        addressCountry: "LK",
      },
    },
  ];

  for (const ld of jsonLdList) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = serializeJsonLd(ld);
    document.head.appendChild(script);
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <AuthProvider>
          <CommerceThemeProvider>
            <div className="flex-1 flex flex-col w-full">
              <App />
            </div>
            <WebVitals />
            <Suspense fallback={null}>
              <AnalyticsTracker />
            </Suspense>
          </CommerceThemeProvider>
        </AuthProvider>
      </StoreProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
