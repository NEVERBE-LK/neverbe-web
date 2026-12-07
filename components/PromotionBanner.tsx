import React from "react";
import Link from "@/src/compat/Link";
import { motion, AnimatePresence } from "framer-motion";
import {
  IoGiftOutline,
  IoFlashOutline,
  IoCheckmarkCircleOutline,
  IoArrowForward,
  IoLockClosedOutline,
  IoAlertCircleOutline,
} from "react-icons/io5";
import usePromotions, { ActivePromotion } from "@/hooks/usePromotions";

interface PromotionBannerProps {
  variant?: "inline" | "sticky" | "card";
  showNearby?: boolean;
  className?: string;
}

const PromotionBanner: React.FC<PromotionBannerProps> = ({
  variant = "inline",
  showNearby = true,
  className = "",
}) => {
  const {
    eligiblePromotions,
    nearbyPromotions,
    restrictedPromotions,
    isLoading,
    hasComboItems,
    isBlocked,
    appliedPromotions,
    totalPromotionDiscount,
  } = usePromotions();

  if (isBlocked && hasComboItems && variant === "inline") {
    return (
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className={`flex items-start gap-4 p-4 bg-card border border-glass-border border-l-4 border-l-accent rounded-xl ${className}`}
      >
        <IoLockClosedOutline
          className="text-primary shrink-0 mt-0.5"
          size={20}
        />
        <div>
          <p className="text-sm font-display font-bold tracking-tight text-primary m-0">
            Promotions Locked
          </p>
          <p className="text-xs text-secondary mt-1 font-medium leading-relaxed m-0">
            Special offers cannot be combined with combo deals. Remove bundle items to unlock.
          </p>
        </div>
      </motion.div>
    );
  }

  if (isLoading) return null;

  const bestPromo = eligiblePromotions[0];
  const nearestPromo = nearbyPromotions[0];

  if (!bestPromo && !nearestPromo && restrictedPromotions.length === 0)
    return null;

  const getIcon = (type: ActivePromotion["type"]) => {
    switch (type) {
      case "BOGO":
        return <IoGiftOutline size={20} className="text-accent" />;
      case "PERCENTAGE":
      case "FIXED":
        return <IoFlashOutline size={20} className="text-accent" />;
      default:
        return <IoCheckmarkCircleOutline size={20} className="text-accent" />;
    }
  };

  if (variant === "inline") {
    const displayPromotions =
      appliedPromotions.length > 0
        ? appliedPromotions
        : bestPromo
          ? [bestPromo]
          : [];
    const hasStackedPromotions = displayPromotions.length > 1;

    return (
      <div className={`space-y-4 animate-fade ${className}`}>
        <AnimatePresence mode="wait">
          {displayPromotions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="p-4 border border-glass-border bg-card relative overflow-hidden rounded-xl"
            >
              <div className="flex items-start gap-3.5">
                <div className="p-2 bg-surface border border-glass-border rounded-lg shrink-0">
                  {getIcon(displayPromotions[0].type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-display font-bold tracking-tight text-primary m-0">
                        {hasStackedPromotions
                          ? `${displayPromotions.length} Offers Applied`
                          : displayPromotions[0].name}
                      </p>
                      <p className="text-xs text-secondary mt-1 font-medium line-clamp-2 m-0">
                        {hasStackedPromotions
                          ? displayPromotions.map((p) => p.name).join(" + ")
                          : displayPromotions[0].message}
                      </p>
                    </div>
                    {totalPromotionDiscount > 0 && (
                      <p className="text-base font-display font-bold text-warning whitespace-nowrap tracking-tight m-0">
                        -Rs. {totalPromotionDiscount.toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {showNearby && nearestPromo && !bestPromo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-4 bg-card border border-glass-border rounded-xl"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-start gap-3">
                <div className="bg-surface border border-glass-border p-1.5 rounded-lg text-accent shrink-0">
                  <IoAlertCircleOutline size={18} />
                </div>
                <div>
                  <p className="text-sm font-display font-bold tracking-tight text-primary m-0">
                    Unlock Special Savings
                  </p>
                  <p className="text-xs text-secondary mt-1 font-medium m-0">
                    Spend{" "}
                    <span className="text-primary font-bold">
                      Rs. {nearestPromo.remaining?.toLocaleString()}
                    </span>{" "}
                    more to get {nearestPromo.name}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-bold text-accent bg-surface border border-glass-border px-2 py-0.5 rounded-md">
                {nearestPromo.progress}%
              </span>
            </div>

            <div className="w-full h-1.5 bg-surface overflow-hidden rounded-full border border-glass-border">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${nearestPromo.progress}%` }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-accent origin-left rounded-full"
              />
            </div>
          </motion.div>
        )}
      </div>
    );
  }

  if (variant === "sticky") {
    const promo = bestPromo || nearestPromo;
    if (!promo) return null;

    return (
      <motion.div
        initial={{ y: -24 }}
        animate={{ y: 0 }}
        className="w-full bg-accent text-accent-text py-2.5 px-4 border-b border-glass-border"
      >
        <div className="max-w-content mx-auto flex items-center justify-center">
          <p className="text-xs font-semibold tracking-wider flex items-center gap-2.5 m-0 text-accent-text">
            <IoFlashOutline size={15} />
            {promo.isEligible ? (
              <>
                <span>{promo.message}</span>
                {promo.savings && (
                  <span className="bg-card text-primary px-2.5 py-0.5 rounded-md font-mono text-[11px] font-bold ml-1">
                    SAVE RS. {promo.savings.toLocaleString()}
                  </span>
                )}
              </>
            ) : (
              <span>
                Add Rs. {promo.remaining?.toLocaleString()} for{" "}
                <span className="font-bold underline underline-offset-4">
                  {promo.name}
                </span>
              </span>
            )}
          </p>
        </div>
      </motion.div>
    );
  }

  if (variant === "card") {
    return (
      <div className="grid gap-6">
        {eligiblePromotions.map((promo) => (
          <motion.div
            key={promo.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 md:p-8 border border-glass-border bg-card rounded-2xl flex flex-col md:flex-row items-center gap-6 md:gap-10 hover:border-glass-border-hover transition-colors"
          >
            <div className="w-16 h-16 bg-surface border border-glass-border rounded-xl flex items-center justify-center text-accent shrink-0">
              {getIcon(promo.type)}
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row items-center md:items-center gap-3 mb-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-accent text-accent-text px-2.5 py-1 rounded-md">
                  Active Offer
                </span>
                <h3 className="text-2xl font-display font-bold tracking-tight text-primary m-0">
                  {promo.name}
                </h3>
              </div>
              <p className="text-sm text-secondary font-medium leading-relaxed mb-4 max-w-xl m-0 line-clamp-3">
                {promo.description}
              </p>
              {promo.savings && (
                <div className="inline-flex items-baseline gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                    Your Benefit:
                  </span>
                  <span className="text-2xl font-display font-bold text-warning tracking-tight">
                    - Rs. {promo.savings.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <Link
              href="/checkout"
              className="commerce-primary whitespace-nowrap"
            >
              Get Saving <IoArrowForward size={16} />
            </Link>
          </motion.div>
        ))}
      </div>
    );
  }

  return null;
};

export default PromotionBanner;
