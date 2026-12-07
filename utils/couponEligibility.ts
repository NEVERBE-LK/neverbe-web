import { BagItem } from "@/interfaces/BagItem";
import { Coupon } from "@/interfaces/Coupon";

export interface CouponEligibility {
  supported: boolean;
  reason?: string;
  benefitLabel: string;
  conditionHint?: string;
}

const normalize = (value?: string) => (value || "").trim().toLowerCase();

export function formatCouponBenefit(coupon: Coupon): string {
  if (coupon.discountType === "FREE_SHIPPING") {
    return "Free Shipping";
  }
  if (coupon.discountType === "PERCENTAGE") {
    return coupon.maxDiscount
      ? `${coupon.discountValue}% Off (Max Rs. ${Number(coupon.maxDiscount).toLocaleString()})`
      : `${coupon.discountValue}% Off`;
  }
  return `Rs. ${Number(coupon.discountValue).toLocaleString()} Off`;
}

export function buildCouponConditionHint(coupon: Coupon): string | undefined {
  const parts: string[] = [];
  if (coupon.minOrderAmount && coupon.minOrderAmount > 0) {
    parts.push(`Min Rs. ${Number(coupon.minOrderAmount).toLocaleString()}`);
  }
  if (coupon.minQuantity && coupon.minQuantity > 0) {
    parts.push(`${coupon.minQuantity}+ items`);
  }
  if (coupon.applicableCategories && coupon.applicableCategories.length > 0) {
    parts.push(coupon.applicableCategories.join(", "));
  }
  if (coupon.firstOrderOnly) {
    parts.push("1st order");
  }
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

/**
 * Evaluates whether an active coupon can be applied to the current cart
 * using the same eligibility guards enforced by the backend ValidateCoupon endpoint.
 */
export function evaluateCouponEligibility(
  coupon: Coupon,
  bagItems: BagItem[],
  netCartTotal: number,
  options?: {
    userId?: string;
    serverRejectionReason?: string;
  },
): CouponEligibility {
  const benefitLabel = formatCouponBenefit(coupon);
  const conditionHint = buildCouponConditionHint(coupon);

  if (options?.serverRejectionReason) {
    return {
      supported: false,
      reason: options.serverRejectionReason,
      benefitLabel,
      conditionHint,
    };
  }

  if (!bagItems || bagItems.length === 0) {
    return {
      supported: false,
      reason: "Add items to your bag",
      benefitLabel,
      conditionHint,
    };
  }

  if (bagItems.some((item) => item.isComboItem || Boolean(item.comboId))) {
    return {
      supported: false,
      reason: "Cannot combine with bundles",
      benefitLabel,
      conditionHint,
    };
  }

  if (coupon.usageLimit && coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) {
    return {
      supported: false,
      reason: "Usage limit reached",
      benefitLabel,
      conditionHint,
    };
  }

  if (coupon.restrictedToUsers && coupon.restrictedToUsers.length > 0) {
    const uid = options?.userId?.trim();
    if (!uid || !coupon.restrictedToUsers.includes(uid)) {
      return {
        supported: false,
        reason: "Selected accounts only",
        benefitLabel,
        conditionHint,
      };
    }
  }

  if (coupon.minOrderAmount && netCartTotal < coupon.minOrderAmount) {
    const shortfall = Math.ceil(coupon.minOrderAmount - netCartTotal);
    return {
      supported: false,
      reason: `Add Rs. ${shortfall.toLocaleString()} more`,
      benefitLabel,
      conditionHint,
    };
  }

  const totalQty = bagItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
  if (coupon.minQuantity && totalQty < coupon.minQuantity) {
    return {
      supported: false,
      reason: `Requires ${coupon.minQuantity}+ items`,
      benefitLabel,
      conditionHint,
    };
  }

  let eligibleItems = [...bagItems];

  if (coupon.applicableProductVariants && coupon.applicableProductVariants.length > 0) {
    eligibleItems = eligibleItems.filter((item) =>
      coupon.applicableProductVariants!.some((target) => {
        if (target.productId !== item.itemId) return false;
        if (!target.variantIds || target.variantIds.length === 0) return true;
        return target.variantIds.includes(item.variantId);
      }),
    );
    if (eligibleItems.length === 0) {
      return {
        supported: false,
        reason: "Selected product options only",
        benefitLabel,
        conditionHint,
      };
    }
  } else if (coupon.applicableProducts && coupon.applicableProducts.length > 0) {
    eligibleItems = eligibleItems.filter((item) =>
      coupon.applicableProducts!.includes(item.itemId),
    );
    if (eligibleItems.length === 0) {
      return {
        supported: false,
        reason: "Selected products only",
        benefitLabel,
        conditionHint,
      };
    }
  }

  if (coupon.applicableCategories && coupon.applicableCategories.length > 0) {
    const allowedCats = coupon.applicableCategories.map(normalize);
    eligibleItems = eligibleItems.filter(
      (item) => Boolean(item.category) && allowedCats.includes(normalize(item.category)),
    );
    if (eligibleItems.length === 0) {
      return {
        supported: false,
        reason: `${coupon.applicableCategories.join(" / ")} only`,
        benefitLabel,
        conditionHint,
      };
    }
  }

  if (coupon.excludedProducts && coupon.excludedProducts.length > 0) {
    eligibleItems = eligibleItems.filter(
      (item) => !coupon.excludedProducts!.includes(item.itemId),
    );
    if (eligibleItems.length === 0) {
      return {
        supported: false,
        reason: "Excluded on selected item(s)",
        benefitLabel,
        conditionHint,
      };
    }
  }

  return {
    supported: true,
    benefitLabel,
    conditionHint,
  };
}
