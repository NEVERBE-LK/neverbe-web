import React, { useEffect, useId, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import useCoupon from "@/hooks/useCoupon";
import Spinner from "./Spinner";
import { RootState } from "@/redux/store";
import { Coupon } from "@/interfaces/Coupon";
import { getActiveCoupons } from "@/actions/promotionAction";
import { evaluateCouponEligibility } from "@/utils/couponEligibility";
import { getGuestId } from "@/utils/guestSession";

let activeCouponsCache: { data: Coupon[]; fetchedAt: number } | null = null;
let activeCouponsInFlight: Promise<Coupon[]> | null = null;
const COUPON_CACHE_TTL_MS = 60_000;

async function fetchActiveCouponsCached(): Promise<Coupon[]> {
  if (
    activeCouponsCache &&
    Date.now() - activeCouponsCache.fetchedAt < COUPON_CACHE_TTL_MS
  ) {
    return activeCouponsCache.data;
  }
  if (!activeCouponsInFlight) {
    activeCouponsInFlight = getActiveCoupons()
      .then((res) => {
        const list = Array.isArray(res) ? (res as Coupon[]) : [];
        activeCouponsCache = { data: list, fetchedAt: Date.now() };
        return list;
      })
      .finally(() => {
        activeCouponsInFlight = null;
      });
  }
  return activeCouponsInFlight;
}

export default function CouponInput({
  className = "",
  onDiscountChange,
}: {
  className?: string;
  onDiscountChange?: (discount: number) => void;
}) {
  const inputId = useId();
  const bagItems = useSelector((state: RootState) => state.bag.bag);
  const {
    couponState,
    setCode,
    validateCoupon,
    removeCouponFromCart,
    isBlocked,
    hasComboItems,
    rejectedReasons,
  } = useCoupon({ autoValidate: false, debounceMs: 600 });

  const [coupons, setCoupons] = useState<Coupon[]>(
    () => activeCouponsCache?.data ?? [],
  );

  useEffect(() => {
    let active = true;
    fetchActiveCouponsCached()
      .then((list) => {
        if (active) setCoupons(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    onDiscountChange?.(couponState.discount);
  }, [couponState.discount, onDiscountChange]);

  const netCartTotal = useMemo(
    () =>
      bagItems.reduce(
        (sum, item) =>
          sum + Math.max(0, item.price * item.quantity - (item.discount || 0)),
        0,
      ),
    [bagItems],
  );

  const guestId = useMemo(() => getGuestId() || undefined, []);

  const evaluatedCoupons = useMemo(() => {
    const items = coupons.map((coupon) => {
      const codeKey = coupon.code.trim().toUpperCase();
      const eligibility = evaluateCouponEligibility(
        coupon,
        bagItems,
        netCartTotal,
        {
          userId: guestId,
          serverRejectionReason: rejectedReasons[codeKey],
        },
      );
      const isApplied =
        couponState.isApplied &&
        couponState.code.trim().toUpperCase() === codeKey;
      return { coupon, eligibility, isApplied };
    });

    return items.sort((a, b) => {
      if (a.isApplied !== b.isApplied) return a.isApplied ? -1 : 1;
      if (a.eligibility.supported !== b.eligibility.supported) {
        return a.eligibility.supported ? -1 : 1;
      }
      return 0;
    });
  }, [
    coupons,
    bagItems,
    netCartTotal,
    guestId,
    rejectedReasons,
    couponState.isApplied,
    couponState.code,
  ]);

  const supportedCount = evaluatedCoupons.filter(
    (entry) => entry.eligibility.supported,
  ).length;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (!couponState.isApplied && !isBlocked) {
        validateCoupon();
      }
    }
  };

  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (couponState.isApplied) {
      removeCouponFromCart();
    } else if (!isBlocked) {
      validateCoupon();
    }
  };

  const handleChipClick = (code: string, isApplied: boolean) => {
    if (couponState.isValidating || isBlocked) return;
    if (isApplied) {
      removeCouponFromCart();
      return;
    }
    setCode(code);
    void validateCoupon(true, code);
  };

  return (
    <div className={`commerce-coupon ${className}`}>
      {isBlocked && hasComboItems && (
        <p className="commerce-muted">
          Coupons cannot be combined with this bundle.
        </p>
      )}
      <div className="commerce-coupon-inner flex items-center gap-2.5">
        <label className="sr-only" htmlFor={inputId}>
          Promo code
        </label>
        <input
          id={inputId}
          value={couponState.code}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Promo code"
          disabled={couponState.isApplied || isBlocked}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={handleButtonClick}
          disabled={isBlocked || couponState.isValidating}
        >
          {couponState.isValidating ? (
            <Spinner />
          ) : couponState.isApplied ? (
            "Remove"
          ) : (
            "Apply"
          )}
        </button>
      </div>
      {!couponState.isValidating && couponState.message && (
        <p
          className={`commerce-coupon-message text-[11px] mt-1.5 ${
            couponState.messageType === "success"
              ? "text-accent font-bold"
              : couponState.messageType === "error" ||
                couponState.messageType === "restricted"
              ? "text-error font-medium"
              : "text-secondary"
          }`}
          role="status"
        >
          {couponState.message}
        </p>
      )}

      {evaluatedCoupons.length > 0 && bagItems.length > 0 && (
        <div
          className="commerce-coupon-list"
          aria-label="Available checkout coupons"
        >
          <span className="commerce-coupon-list-label">
            Available Coupons ({supportedCount} ready)
          </span>
          <div className="commerce-coupon-items">
            {evaluatedCoupons.map(({ coupon, eligibility, isApplied }) => (
              <button
                key={coupon.id || coupon.code}
                type="button"
                disabled={!eligibility.supported || couponState.isValidating}
                onClick={() => handleChipClick(coupon.code, isApplied)}
                title={
                  eligibility.supported
                    ? `Apply ${coupon.code}: ${coupon.description || eligibility.benefitLabel}`
                    : eligibility.reason
                }
                className={`commerce-coupon-chip ${
                  isApplied
                    ? "is-applied"
                    : eligibility.supported
                    ? "is-supported"
                    : "is-unsupported"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="commerce-coupon-code-pill">{coupon.code}</span>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-bold truncate">
                      {eligibility.benefitLabel}
                    </span>
                    {eligibility.conditionHint && (
                      <span className="block text-[10px] text-secondary truncate">
                        {eligibility.conditionHint}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    isApplied
                      ? "text-accent"
                      : eligibility.supported
                      ? "text-accent"
                      : "text-muted"
                  }`}
                >
                  {isApplied
                    ? "Applied"
                    : eligibility.supported
                    ? "Apply"
                    : eligibility.reason || "Unavailable"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
