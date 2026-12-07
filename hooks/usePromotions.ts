import { useState, useEffect, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { applyPromotions, removePromotion } from "@/redux/bagSlice/bagSlice";
import { getPublicPromotions } from "@/actions/publicPromotions";
import {
  calculateTotal,
  calculateTotalDiscount,
} from "@/utils/bagCalculations";
import {
  evaluateCartPromotions,
  round2,
  type EvaluatedPromotion,
  type RawPromotion,
} from "@/utils/promoEngine";

export type ActivePromotion = EvaluatedPromotion;

interface UsePromotionsReturn {
  activePromotions: ActivePromotion[];
  eligiblePromotions: ActivePromotion[];
  nearbyPromotions: ActivePromotion[];
  restrictedPromotions: ActivePromotion[];
  isLoading: boolean;
  hasComboItems: boolean;
  isBlocked: boolean;
  appliedPromotion: ActivePromotion | null;
  appliedPromotions: ActivePromotion[];
  totalPromotionDiscount: number;
  hasFreeShippingPromotion: boolean;
  refreshPromotions: () => Promise<void>;
}

export const usePromotions = (): UsePromotionsReturn => {
  const dispatch = useDispatch();
  const bagItems = useSelector((state: RootState) => state.bag.bag);
  const appliedPromotionId = useSelector(
    (state: RootState) => state.bag.promotionId,
  );
  const promoFreeShipping = useSelector(
    (state: RootState) => state.bag.promoFreeShipping,
  );
  const appliedPromotionIds = useSelector(
    (state: RootState) => state.bag.promotionIds,
  );
  const totalPromotionDiscount = useSelector(
    (state: RootState) => state.bag.promotionDiscount,
  );
  const [promotions, setPromotions] = useState<ActivePromotion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const lastBagHash = useRef<string>("");

  const hasComboItems = bagItems.some((item) => item.isComboItem === true);
  const isBlocked = hasComboItems;
  const cartTotal = round2(
    Math.max(0, calculateTotal(bagItems) - calculateTotalDiscount(bagItems)),
  );

  const getBagHash = useCallback(() => {
    return bagItems
      .map(
        (item) =>
          `${item.itemId}-${item.variantId}-${item.size}-${item.quantity}-${item.discount}-${item.isComboItem ? 1 : 0}`,
      )
      .sort()
      .join("|");
  }, [bagItems]);

  const fetchPromotions = useCallback(async () => {
    if (hasComboItems || bagItems.length === 0) {
      setPromotions([]);
      dispatch(removePromotion());
      return;
    }

    setIsLoading(true);
    try {
      const data = await getPublicPromotions<RawPromotion>();
      if (data) {
        const { promotions: processed, winners } = evaluateCartPromotions(
          data,
          bagItems,
          cartTotal,
        );
        setPromotions(processed);

        if (winners.length > 0) {
          dispatch(applyPromotions(winners));
        } else {
          dispatch(removePromotion());
        }
      }
    } catch (error) {
      console.error("Error fetching promotions:", error);
    } finally {
      setIsLoading(false);
    }
  }, [bagItems, cartTotal, hasComboItems, dispatch]);

  useEffect(() => {
    const currentHash = getBagHash();
    const bagChanged = currentHash !== lastBagHash.current;
    lastBagHash.current = currentHash;

    if (hasComboItems || bagItems.length === 0) {
      setPromotions([]);
      dispatch(removePromotion());
      return;
    }

    if (bagChanged || promotions.length === 0) {
      void fetchPromotions();
    }
  }, [bagItems, hasComboItems, getBagHash, fetchPromotions, dispatch, promotions.length]);

  const eligiblePromotions = promotions.filter((p) => p.isEligible);
  const nearbyPromotions = promotions.filter(
    (p) => !p.isEligible && !p.isRestricted && (p.progress || 0) >= 50,
  );
  const restrictedPromotions = promotions.filter(
    (p) => !p.isEligible && p.isRestricted,
  );
  const appliedPromotion =
    promotions.find((p) => p.id === appliedPromotionId) || null;
  const appliedPromotionsFromState = promotions.filter((p) =>
    appliedPromotionIds.includes(p.id),
  );

  return {
    activePromotions: promotions,
    eligiblePromotions,
    nearbyPromotions,
    restrictedPromotions,
    isLoading,
    hasComboItems,
    isBlocked,
    appliedPromotion,
    appliedPromotions: appliedPromotionsFromState,
    totalPromotionDiscount,
    hasFreeShippingPromotion:
      promoFreeShipping ||
      appliedPromotionsFromState.some((p) => Boolean(p.isFreeShipping)),
    refreshPromotions: fetchPromotions,
  };
};

export default usePromotions;
