import React from "react";
import { shippingReturnPolicy } from "@/constants";

const ShippingReturnPolicyContent = () => {
  return (
    <div className="flex flex-col gap-6">
      {shippingReturnPolicy.map((item, index) => (
        <div
          key={index}
          className="v2-glass p-6 sm:p-8 rounded-2xl border border-glass-border hover:border-glass-border-hover transition-all group"
        >
          <div className="flex items-center gap-3.5 mb-3">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-primary m-0">
              {item.title}
            </h2>
          </div>
          <p className="text-xs md:text-sm font-medium leading-relaxed text-secondary whitespace-pre-line m-0">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  );
};

export default ShippingReturnPolicyContent;
