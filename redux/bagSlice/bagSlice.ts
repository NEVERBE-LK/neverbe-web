import { BagItem } from "@/interfaces/BagItem";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AppliedPromotion {
  id: string;
  name: string;
  discount: number;
}

interface BagSlice {
  bag: BagItem[];
  showBag: boolean;
  couponCode: string | null;
  couponDiscount: number;
  couponFreeShipping: boolean;
  promotionId: string | null; // Primary (backward compat)
  promotionIds: string[]; // All stacked promotion IDs
  promotionDiscount: number; // Total combined discount
  promoFreeShipping: boolean;
  appliedPromotions: AppliedPromotion[]; // Detailed breakdown
}

const isSameBagLine = (
  a: Pick<BagItem, "itemId" | "variantId" | "size" | "isComboItem" | "comboId">,
  b: Pick<BagItem, "itemId" | "variantId" | "size" | "isComboItem" | "comboId">,
) =>
  a.itemId === b.itemId &&
  a.variantId === b.variantId &&
  a.size === b.size &&
  Boolean(a.isComboItem) === Boolean(b.isComboItem) &&
  (a.comboId || "") === (b.comboId || "");

const clearPersistedCouponState = (state: BagSlice) => {
  state.couponCode = null;
  state.couponDiscount = 0;
  state.couponFreeShipping = false;
  window.localStorage.removeItem("NEVERBECouponCode");
  window.localStorage.removeItem("NEVERBEDiscount");
  window.localStorage.removeItem("NEVERBECouponFreeShipping");
};

const bagContainsComboItem = (items: BagItem[]) =>
  items.some((item) => Boolean(item.isComboItem) || Boolean(item.comboId));

const initialState: BagSlice = {
  bag: [],
  showBag: false,
  couponCode: null,
  couponDiscount: 0,
  couponFreeShipping: false,
  promotionId: null,
  promotionIds: [],
  promotionDiscount: 0,
  promoFreeShipping: false,
  appliedPromotions: [],
};

const bagSlice = createSlice({
  name: "bag",
  initialState,
  reducers: {
    initializeBag(state) {
      const bag = window.localStorage.getItem("NEVERBEBag");
      const couponCode = window.localStorage.getItem("NEVERBECouponCode");
      const couponDiscount = window.localStorage.getItem("NEVERBEDiscount");

      const couponFreeShipping = window.localStorage.getItem("NEVERBECouponFreeShipping") === "true";

      if (bag) {
        state.bag = JSON.parse(bag);
      } else {
        state.bag = [];
        window.localStorage.setItem("NEVERBEBag", JSON.stringify([]));
      }

      if (bagContainsComboItem(state.bag)) {
        clearPersistedCouponState(state);
      } else {
        if (couponCode) state.couponCode = couponCode;
        if (couponDiscount) state.couponDiscount = Number(couponDiscount);
        state.couponFreeShipping = couponCode ? couponFreeShipping : false;
      }
      // Note: promotions are session-only, not persisted
    },
    applyCoupon(
      state,
      action: PayloadAction<{ code: string; discount: number; freeShipping?: boolean }>,
    ) {
      state.couponCode = action.payload.code;
      state.couponDiscount = action.payload.discount;
      state.couponFreeShipping = Boolean(action.payload.freeShipping);
      window.localStorage.setItem("NEVERBECouponCode", action.payload.code);
      window.localStorage.setItem(
        "NEVERBEDiscount",
        action.payload.discount.toString()
      );
      window.localStorage.setItem(
        "NEVERBECouponFreeShipping",
        String(state.couponFreeShipping),
      );
    },
    removeCoupon(state) {
      clearPersistedCouponState(state);
    },
    applyPromotion(
      state,
      action: PayloadAction<{ id: string; name?: string; discount: number; isFreeShipping?: boolean }>
    ) {
      // Single promotion - backward compatibility
      state.promotionId = action.payload.id;
      state.promotionIds = [action.payload.id];
      state.promotionDiscount = action.payload.discount;
      state.promoFreeShipping = Boolean(action.payload.isFreeShipping);
      state.appliedPromotions = [
        {
          id: action.payload.id,
          name: action.payload.name || "Promotion",
          discount: action.payload.discount,
        },
      ];
    },
    // New action for applying multiple stacked promotions
    applyPromotions(
      state,
      action: PayloadAction<{ id: string; name: string; discount: number; isFreeShipping?: boolean }[]>
    ) {
      const promotions = action.payload;
      if (promotions.length === 0) {
        state.promotionId = null;
        state.promotionIds = [];
        state.promotionDiscount = 0;
        state.promoFreeShipping = false;
        state.appliedPromotions = [];
        return;
      }

      state.promotionId = promotions[0].id; // Primary for backward compat
      state.promotionIds = promotions.map((p) => p.id);
      state.promotionDiscount = promotions.reduce(
        (sum, p) => sum + p.discount,
        0
      );
      state.promoFreeShipping = promotions.some((p) => Boolean(p.isFreeShipping));
      state.appliedPromotions = promotions.map(({ id, name, discount }) => ({
        id,
        name,
        discount,
      }));
    },
    removePromotion(state) {
      state.promotionId = null;
      state.promotionIds = [];
      state.promotionDiscount = 0;
      state.promoFreeShipping = false;
      state.appliedPromotions = [];
    },

    addToBag(state, action: PayloadAction<BagItem>) {
      const rawBag = window.localStorage.getItem("NEVERBEBag");
      const itemBag: BagItem[] = rawBag ? JSON.parse(rawBag) : [...state.bag];
      let doesExist = false;
      state.bag = itemBag.map((item: BagItem) => {
        if (isSameBagLine(item, action.payload)) {
          item.quantity += action.payload.quantity;
          item.discount += action.payload.discount;
          doesExist = true;
          return item;
        }
        return item;
      });
      if (!doesExist) {
        state.bag.push(action.payload);
      }
      if (bagContainsComboItem(state.bag)) {
        clearPersistedCouponState(state);
      }
      window.localStorage.setItem("NEVERBEBag", JSON.stringify(state.bag));
    },
    addMultipleToBag(state, action: PayloadAction<BagItem[]>) {
      const newItems = action.payload;
      const currentBag: BagItem[] = [...state.bag];

      newItems.forEach((newItem) => {
        const existingIndex = currentBag.findIndex((item) =>
          isSameBagLine(item, newItem),
        );

        if (existingIndex > -1) {
          currentBag[existingIndex].quantity += newItem.quantity;
          currentBag[existingIndex].discount += newItem.discount;
        } else {
          currentBag.push(newItem);
        }
      });

      state.bag = currentBag;
      if (bagContainsComboItem(state.bag)) {
        clearPersistedCouponState(state);
      }
      window.localStorage.setItem("NEVERBEBag", JSON.stringify(state.bag));
    },
    removeFromBag(state, action) {
      const raw = window.localStorage.getItem("NEVERBEBag");
      const parsed: BagItem[] = raw ? JSON.parse(raw) : [...state.bag];
      state.bag = parsed.filter((item: BagItem) => !isSameBagLine(item, action.payload));
      window.localStorage.setItem("NEVERBEBag", JSON.stringify(state.bag));
    },
    updateQuantity(state, action) {
      const { itemId, variantId, size, quantity, isComboItem, comboId } = action.payload;
      const item = state.bag.find((bagItem) =>
        isSameBagLine(bagItem, { itemId, variantId, size, isComboItem, comboId }),
      );
      if (item && Number.isInteger(quantity) && quantity >= 1 && quantity <= (item.maxQuantity || 10) && !item.isComboItem) {
        item.discount = item.quantity > 0 ? Math.round((item.discount / item.quantity) * quantity) : 0;
        item.quantity = quantity;
      }
      window.localStorage.setItem("NEVERBEBag", JSON.stringify(state.bag));
    },
    showBag(state) {
      state.showBag = true;
    },
    hideBag(state) {
      state.showBag = false;
    },
    clearBag(state) {
      state.bag = [];
      state.couponCode = null;
      state.couponDiscount = 0;
      state.couponFreeShipping = false;
      state.promotionId = null;
      state.promotionIds = [];
      state.promotionDiscount = 0;
      state.promoFreeShipping = false;
      state.appliedPromotions = [];
      window.localStorage.setItem("NEVERBEBag", JSON.stringify([]));
      window.localStorage.removeItem("NEVERBECouponCode");
      window.localStorage.removeItem("NEVERBEDiscount");
      window.localStorage.removeItem("NEVERBECouponFreeShipping");
    },
    // Remove all items from a specific combo
    removeComboFromBag(state, action: PayloadAction<string>) {
      const comboId = action.payload;
      state.bag = state.bag.filter((item) => item.comboId !== comboId);
      window.localStorage.setItem("NEVERBEBag", JSON.stringify(state.bag));
    },
  },
});

export const {
  initializeBag,
  addToBag,
  removeFromBag,
  clearBag,
  updateQuantity,
  showBag,
  hideBag,
  applyCoupon,
  removeCoupon,
  applyPromotion,
  applyPromotions,
  removePromotion,
  addMultipleToBag,
  removeComboFromBag,
} = bagSlice.actions;
export default bagSlice.reducer;
