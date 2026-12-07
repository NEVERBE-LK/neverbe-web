import React from "react";
import { ContactUs } from "@/constants";

const MapSection = () => {
  return (
    <section className="w-full relative h-[420px] sm:h-[480px] lg:h-[520px] rounded-2xl border border-glass-border overflow-hidden bg-card">
      {/* Label Overlay */}
      <div className="absolute top-4 right-4 sm:top-5 sm:right-5 z-10 bg-card/95 backdrop-blur-md px-3.5 py-2 rounded-lg border border-glass-border pointer-events-none">
        <h2 className="text-xs font-black uppercase tracking-widest text-primary m-0">
          Store Location
        </h2>
      </div>

      <iframe
        src={ContactUs.embeddedMap}
        loading="eager"
        title="neverbe. Store Location"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        className="absolute inset-0 w-full h-full border-0 block"
      />
    </section>
  );
};

export default MapSection;
