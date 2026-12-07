import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "@/app/globals.css";
import "@/app/sportswear.css";
import "@/app/commerce.css";
import { themeCss } from "@/config/theme";
import { baseOrganizationAndStoreJsonLd } from "@/utils/routeSeo";
import { serializeJsonLd } from "@/utils/seo";
import StoreProvider from "@/app/(site)/components/StoreProvider";
import CommerceThemeProvider from "@/components/CommerceThemeProvider";
import App from "./App";

// Inject design-token CSS variables once
if (typeof document !== "undefined" && !document.getElementById("neverbe-theme")) {
  const styleEl = document.createElement("style");
  styleEl.id = "neverbe-theme";
  styleEl.textContent = themeCss;
  document.head.appendChild(styleEl);

  if (!document.querySelector('script[data-edge-jsonld="true"]')) {
    for (const ld of baseOrganizationAndStoreJsonLd()) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-edge-jsonld", "true");
      script.textContent = serializeJsonLd(ld);
      document.head.appendChild(script);
    }
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <CommerceThemeProvider>
          <Toaster position="top-right" />
          <div className="flex-1 flex flex-col w-full">
            <App />
          </div>
        </CommerceThemeProvider>
      </StoreProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
