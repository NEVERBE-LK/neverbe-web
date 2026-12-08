import type { BagItem } from "@/interfaces/BagItem";
import type {
  ProductVariantTarget,
  Promotion,
  PromotionCondition,
} from "@/interfaces/Promotion";
import { isPromotionDateValid } from "@/utils/promotionUtils";

export interface RawPromotion extends Partial<Promotion> {
  id: string;
  name: string;
  description: string;
  type: Promotion["type"];
}

export interface EvaluatedPromotion {
  id: string;
  name: string;
  description: string;
  type: Promotion["type"];
  priority?: number;
  stackable?: boolean;
  discountValue?: number;
  minOrderAmount?: number;
  applicableProducts?: string[];
  applicableProductVariants?: ProductVariantTarget[];
  applicableCategories?: string[];
  applicableBrands?: string[];
  excludedProducts?: string[];
  message: string;
  savings?: number;
  isEligible: boolean;
  isRestricted?: boolean;
  restrictionReason?: string;
  progress?: number;
  remaining?: number;
  isFreeShipping?: boolean;
  isActive?: boolean;
  bannerUrl?: string;
}

export interface CartPromoWinner {
  id: string;
  name: string;
  discount: number;
  isFreeShipping?: boolean;
}

export const round2 = (value: number): number => Math.round(value * 100) / 100;

function isMinAmountCondition(type: string): boolean {
  return type === "MIN_AMOUNT" || type === "MIN_ORDER_AMOUNT";
}

function filterItemsByTargets(
  items: BagItem[],
  targets: ProductVariantTarget[],
): BagItem[] {
  return items.filter((item) =>
    targets.some((target) => {
      if (item.itemId !== target.productId) return false;
      if (!target.variantMode || target.variantMode === "ALL_VARIANTS") {
        return true;
      }
      if (target.variantMode === "SPECIFIC_VARIANTS" && target.variantIds) {
        return Boolean(item.variantId && target.variantIds.includes(item.variantId));
      }
      return false;
    }),
  );
}

export function extractSpecificProductTargets(
  promo: Pick<RawPromotion, "conditions">,
): ProductVariantTarget[] {
  const conditions = Array.isArray(promo.conditions) ? promo.conditions : [];
  const targets: ProductVariantTarget[] = [];
  for (const c of conditions) {
    if (c?.type !== "SPECIFIC_PRODUCT") continue;
    if (typeof c.value === "string" && c.value.trim()) {
      targets.push({
        productId: c.value.trim(),
        variantMode: c.variantMode || "ALL_VARIANTS",
        variantIds: Array.isArray(c.variantIds) ? c.variantIds : [],
      });
    }
    if (Array.isArray(c.productIds)) {
      for (const pid of c.productIds) {
        if (typeof pid === "string" && pid.trim()) {
          targets.push({
            productId: pid.trim(),
            variantMode: c.variantMode || "ALL_VARIANTS",
            variantIds: Array.isArray(c.variantIds) ? c.variantIds : [],
          });
        }
      }
    }
  }
  return targets;
}

/**
 * Mirrors server `eligiblePromotionItems` strictly so cart/checkout math
 * matches authoritative order totals down to the cent.
 */
export function getEligibleItemsForPromo(
  promo: RawPromotion,
  items: BagItem[],
): BagItem[] {
  let eligible = [...items];

  if (Array.isArray(promo.excludedProducts) && promo.excludedProducts.length > 0) {
    eligible = eligible.filter(
      (item) => !promo.excludedProducts!.includes(item.itemId),
    );
    if (eligible.length === 0) return [];
  }

  if (
    Array.isArray(promo.applicableProductVariants) &&
    promo.applicableProductVariants.length > 0
  ) {
    eligible = filterItemsByTargets(eligible, promo.applicableProductVariants);
    if (eligible.length === 0) return [];
  }

  const specTargets = extractSpecificProductTargets(promo);
  if (specTargets.length > 0) {
    eligible = filterItemsByTargets(eligible, specTargets);
    if (eligible.length === 0) return [];
  } else if (
    Array.isArray(promo.applicableProducts) &&
    promo.applicableProducts.length > 0
  ) {
    eligible = eligible.filter((item) =>
      promo.applicableProducts!.includes(item.itemId),
    );
    if (eligible.length === 0) return [];
  } else if (
    (Array.isArray(promo.applicableCategories) &&
      promo.applicableCategories.length > 0) ||
    (Array.isArray(promo.applicableBrands) && promo.applicableBrands.length > 0)
  ) {
    if (promo.applicableCategories?.length) {
      const allowedCats = promo.applicableCategories.map((c) => c.trim().toLowerCase());
      eligible = eligible.filter(
        (item) =>
          Boolean(item.category && allowedCats.includes(item.category.trim().toLowerCase())),
      );
    }
    if (promo.applicableBrands?.length) {
      const allowedBrands = promo.applicableBrands.map((b) => b.trim().toLowerCase());
      eligible = eligible.filter(
        (item) =>
          Boolean(item.brand && allowedBrands.includes(item.brand.trim().toLowerCase())),
      );
    }
    if (eligible.length === 0) return [];
  }

  return eligible;
}

export function getPromoAction(promo: RawPromotion): {
  actionType: string;
  value: number;
  maxDiscount: number;
  freeProductId?: string;
} {
  const action = Array.isArray(promo.actions) ? promo.actions[0] : undefined;
  const actionType = String(action?.type || promo.type || "")
    .trim()
    .toUpperCase();
  return {
    actionType,
    value: Number(action?.value) || 0,
    maxDiscount: Number(action?.maxDiscount) || 0,
    freeProductId: action?.freeProductId,
  };
}

export function calculatePromoMonetarySavings(
  promo: RawPromotion,
  items: BagItem[],
): number {
  const eligibleItems = getEligibleItemsForPromo(promo, items);
  if (eligibleItems.length === 0) return 0;

  const { actionType, value, maxDiscount, freeProductId } = getPromoAction(promo);
  if (actionType === "FREE_SHIPPING") {
    return 0;
  }

  const eligibleGross = round2(
    eligibleItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
  );
  const eligibleItemDiscounts = round2(
    eligibleItems.reduce((sum, item) => sum + Math.max(0, item.discount || 0), 0),
  );
  const eligibleQty = eligibleItems.reduce((sum, item) => sum + item.quantity, 0);

  let grossDiscount = 0;
  switch (actionType) {
    case "PERCENTAGE_OFF":
    case "PERCENTAGE": {
      grossDiscount = (eligibleGross * value) / 100;
      if (maxDiscount > 0) {
        grossDiscount = Math.min(grossDiscount, maxDiscount);
      }
      grossDiscount = Math.min(grossDiscount, eligibleGross);
      break;
    }
    case "FIXED_OFF":
    case "FIXED": {
      const minQtyCondition = promo.conditions?.find(
        (c) => c.type === "MIN_QUANTITY",
      );
      const minQtyValue = minQtyCondition ? Number(minQtyCondition.value) : 0;
      if (minQtyValue > 0) {
        const multiplier = Math.floor(eligibleQty / minQtyValue);
        grossDiscount = Math.min(value * multiplier, eligibleGross);
      } else {
        grossDiscount = Math.min(value, eligibleGross);
      }
      break;
    }
    case "FREE_ITEM": {
      if (freeProductId) {
        const freeItem = eligibleItems.find(
          (item) => item.itemId === freeProductId,
        );
        if (freeItem) grossDiscount = freeItem.price;
      }
      break;
    }
    case "BOGO": {
      const flattened: number[] = [];
      for (const item of eligibleItems) {
        for (let i = 0; i < item.quantity; i++) flattened.push(item.price);
      }
      if (flattened.length >= 2) {
        flattened.sort((a, b) => a - b);
        const freeCount = Math.floor(flattened.length / 2);
        grossDiscount = flattened
          .slice(0, freeCount)
          .reduce((acc, price) => acc + price, 0);
      }
      break;
    }
    default:
      return 0;
  }

  return round2(Math.max(0, round2(grossDiscount) - eligibleItemDiscounts));
}

export function checkPromoEligibility(
  promo: RawPromotion,
  items: BagItem[],
  cartNetTotal: number,
): { eligible: boolean; restricted: boolean; reason?: string } {
  const dateCheck = isPromotionDateValid(promo.startDate, promo.endDate);
  if (!dateCheck.valid) {
    return { eligible: false, restricted: false, reason: dateCheck.reason };
  }

  if (
    promo.usageLimit &&
    Number(promo.usageLimit) > 0 &&
    Number(promo.usageCount || 0) >= Number(promo.usageLimit)
  ) {
    return {
      eligible: false,
      restricted: true,
      reason: "Promotion usage limit reached",
    };
  }

  const eligibleItems = getEligibleItemsForPromo(promo, items);
  if (eligibleItems.length === 0) {
    return {
      eligible: false,
      restricted: true,
      reason: "Requires eligible items not in your cart",
    };
  }

  const conditions = Array.isArray(promo.conditions) ? promo.conditions : [];
  if (conditions.length === 0) {
    return { eligible: true, restricted: false };
  }

  const eligibleQty = eligibleItems.reduce((sum, item) => sum + item.quantity, 0);
  const allMet = conditions.every((condition: PromotionCondition) => {
    const condType = String(condition.type);
    if (isMinAmountCondition(condType)) {
      return cartNetTotal >= Number(condition.value);
    }
    switch (condType) {
      case "MIN_QUANTITY":
        return eligibleQty >= Number(condition.value);
      case "CATEGORY": {
        const targetCat = String(condition.value || "").trim().toLowerCase();
        const allowedCats = promo.applicableCategories?.map((c) => c.trim().toLowerCase()) || [];
        return items.some(
          (item) => {
            const cat = (item.category || "").trim().toLowerCase();
            return Boolean(cat) && (cat === targetCat || allowedCats.includes(cat));
          },
        );
      }
      case "CUSTOMER_TAG":
      case "SPECIFIC_PRODUCT":
      default:
        return true;
    }
  });

  return { eligible: allMet, restricted: false };
}

function calculatePromoProgress(
  promo: RawPromotion,
  cartNetTotal: number,
  items: BagItem[],
): { progress: number; remaining: number } {
  const eligibleItems = getEligibleItemsForPromo(promo, items);
  const specTargets = extractSpecificProductTargets(promo);
  const minQtyCondition = promo.conditions?.find(
    (c) => c.type === "MIN_QUANTITY",
  );
  const minAmountCondition = promo.conditions?.find((c) =>
    isMinAmountCondition(String(c.type)),
  );

  if (specTargets.length > 0 && eligibleItems.length === 0) {
    const reqQty = minQtyCondition ? Number(minQtyCondition.value) : 1;
    return { progress: 0, remaining: reqQty };
  }

  if (minQtyCondition) {
    const requiredQty = Math.max(1, Number(minQtyCondition.value));
    const currentQty = eligibleItems.reduce((sum, item) => sum + item.quantity, 0);
    return {
      progress: Math.min(Math.round((currentQty / requiredQty) * 100), 100),
      remaining: Math.max(requiredQty - currentQty, 0),
    };
  }

  if (minAmountCondition) {
    const requiredAmt = Math.max(1, Number(minAmountCondition.value));
    return {
      progress: Math.min(Math.round((cartNetTotal / requiredAmt) * 100), 100),
      remaining: Math.max(requiredAmt - cartNetTotal, 0),
    };
  }

  return { progress: 100, remaining: 0 };
}

function getPromoMessage(promo: RawPromotion, isEligible: boolean): string {
  const { actionType, value } = getPromoAction(promo);
  const minAmount = promo.conditions?.find((c) =>
    isMinAmountCondition(String(c.type)),
  )?.value;

  switch (actionType) {
    case "PERCENTAGE_OFF":
    case "PERCENTAGE": {
      const msg = `Get ${value}% off`;
      if (minAmount && !isEligible) {
        return `${msg} on orders over Rs. ${Number(minAmount).toLocaleString()}`;
      }
      return isEligible ? `${msg} applied!` : msg;
    }
    case "FIXED_OFF":
    case "FIXED":
      return `Save Rs. ${value.toLocaleString()} on your order`;
    case "FREE_SHIPPING":
      return isEligible ? "Free shipping applied!" : "Get free shipping!";
    case "BOGO":
      return "Buy one, get one free!";
    default:
      return promo.description;
  }
}

export function evaluateCartPromotions(
  rawPromos: RawPromotion[],
  bagItems: BagItem[],
  cartNetTotal: number,
): { promotions: EvaluatedPromotion[]; winners: CartPromoWinner[] } {
  const processed: EvaluatedPromotion[] = (rawPromos || [])
    .map((promo) => {
      const eligibilityResult = checkPromoEligibility(
        promo,
        bagItems,
        cartNetTotal,
      );
      const { progress, remaining } = calculatePromoProgress(
        promo,
        cartNetTotal,
        bagItems,
      );
      const { actionType, value } = getPromoAction(promo);
      const isFreeShipping = actionType === "FREE_SHIPPING";
      const savings = eligibilityResult.eligible
        ? calculatePromoMonetarySavings(promo, bagItems)
        : undefined;

      return {
        id: promo.id,
        name: promo.name,
        description: promo.description,
        type: promo.type,
        priority: promo.priority || 0,
        stackable: Boolean(promo.stackable),
        discountValue: value,
        minOrderAmount: Number(
          promo.conditions?.find((c) => isMinAmountCondition(String(c.type)))
            ?.value,
        ) || undefined,
        applicableProducts: promo.applicableProducts,
        applicableProductVariants: promo.applicableProductVariants,
        applicableCategories: promo.applicableCategories,
        applicableBrands: promo.applicableBrands,
        excludedProducts: promo.excludedProducts,
        message: getPromoMessage(promo, eligibilityResult.eligible),
        savings,
        isEligible: eligibilityResult.eligible,
        isRestricted: eligibilityResult.restricted,
        restrictionReason: eligibilityResult.reason,
        progress,
        remaining,
        isFreeShipping,
        isActive: promo.isActive,
        bannerUrl: promo.bannerUrl,
      };
    })
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));

  const winners: CartPromoWinner[] = [];
  let runningDiscount = 0;
  let hasMonetaryPromo = false;
  let monetaryLocked = false;
  let hasFreeShipping = false;

  for (const p of processed) {
    if (!p.isEligible) continue;

    if (p.isFreeShipping) {
      if (!p.stackable && (hasMonetaryPromo || hasFreeShipping)) continue;
      hasFreeShipping = true;
      winners.push({
        id: p.id,
        name: p.name,
        discount: 0,
        isFreeShipping: true,
      });
      if (!p.stackable) monetaryLocked = true;
      continue;
    }

    if (monetaryLocked || (!p.stackable && hasMonetaryPromo)) continue;

    const remainingNet = round2(Math.max(0, cartNetTotal - runningDiscount));
    const capped = round2(Math.min(p.savings || 0, remainingNet));
    if (capped > 0) {
      runningDiscount = round2(runningDiscount + capped);
      winners.push({ id: p.id, name: p.name, discount: capped });
      hasMonetaryPromo = true;
      if (!p.stackable) monetaryLocked = true;
    }
  }

  return { promotions: processed, winners };
}
