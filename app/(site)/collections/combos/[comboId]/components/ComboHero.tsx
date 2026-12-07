import { formatVariantName, getWhatsAppUrl } from "@/utils/formatting";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Image from "@/src/compat/Image";
import Link from "@/src/compat/Link";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "@/src/compat/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { IoCheckmark, IoChevronForward } from "react-icons/io5";
import { FaWhatsapp, FaTruckFast, FaArrowRotateLeft } from "react-icons/fa6";

import { AppDispatch, RootState } from "@/redux/store";
import { addMultipleToBag } from "@/redux/bagSlice/bagSlice";
import { ComboProduct, ComboItem } from "@/interfaces/ComboProduct";
import { BagItem, VariantMode } from "@/interfaces";
import SizeGrid from "@/components/SizeGrid";
import axiosInstance from "@/actions/axiosInstance";

// --- Types ---
interface PopulatedComboItem extends ComboItem {
  product: {
    id: string;
    name: string;
    thumbnail: { url: string };
    sellingPrice: number;
    marketPrice: number;
    buyingPrice: number;
    discount: number;
    variants: {
      variantId: string;
      variantName: string;
      images: { url: string }[];
      sizes: string[];
    }[];
  } | null;
  variant?: {
    variantId: string;
    variantName: string;
    images: { url: string }[];
    sizes: string[];
  } | null;
}

interface PopulatedCombo extends Omit<ComboProduct, "items"> {
  items: PopulatedComboItem[];
}

interface ComboSlot {
  slotId: string;
  itemIndex: number;
  unitIndex: number;
  productId: string;
  product: PopulatedComboItem["product"];
  variant: PopulatedComboItem["variant"];
  required: boolean;
  isFreeUnit: boolean;
  label: string;
  variantMode: VariantMode;
  variantIds?: string[];
}

interface SlotSelection {
  slotId: string;
  variantId: string;
  size: string;
  isValid: boolean;
}

interface ComboHeroProps {
  combo: PopulatedCombo;
}

const ComboHero: React.FC<ComboHeroProps> = ({ combo }) => {
  const dispatch: AppDispatch = useDispatch();
  const router = useRouter();
  const bagItems = useSelector((state: RootState) => state.bag.bag);

  const getBagQty = (productId: string, variantId: string, size: string) => {
    return (
      bagItems.find(
        (b) =>
          b.itemId === productId &&
          b.variantId === variantId &&
          b.size === size,
      )?.quantity || 0
    );
  };

  // --- Logic: Expand Items to Slots ---
  const slots = useMemo<ComboSlot[]>(() => {
    const result: ComboSlot[] = [];

    combo.items.forEach((item, itemIndex) => {
      if (!item.product) return;
      const quantity = item.quantity || 1;

      for (let unitIndex = 0; unitIndex < quantity; unitIndex++) {
        const slotId = `${item.productId}-${itemIndex}-${unitIndex}`;
        let isFreeUnit = false;
        let label = item.product.name;

        if (combo.type === "BOGO") {
          const buyQty = combo.buyQuantity || 1;
          const totalUnitsBeforeThis = result.length;
          if (totalUnitsBeforeThis >= buyQty) {
            isFreeUnit = true;
            label = `${item.product.name} (FREE)`;
          }
        } else if (quantity > 1) {
          label = `${item.product.name} #${unitIndex + 1}`;
        }

        result.push({
          slotId,
          itemIndex,
          unitIndex,
          productId: item.productId,
          product: item.product,
          variant: item.variant,
          required: item.required,
          isFreeUnit,
          label,
          variantMode: item.variantMode || "ALL_VARIANTS",
          variantIds: item.variantIds,
        });
      }
    });
    return result;
  }, [combo.items, combo.type, combo.buyQuantity]);

  // --- State ---
  const [selections, setSelections] = useState<Record<string, SlotSelection>>(
    {},
  );
  const [stockStatus, setStockStatus] = useState<Record<string, number>>({});
  const [stockLoading, setStockLoading] = useState<Record<string, boolean>>({});
  const [activeSlotIndex, setActiveSlotIndex] = useState(0);

  // --- Logic: Initialize ---
  useEffect(() => {
    const initialSelections: Record<string, SlotSelection> = {};
    slots.forEach((slot) => {
      if (slot.product) {
        const variants = slot.product.variants ?? [];
        const allowedVariants =
          slot.variantMode === "SPECIFIC_VARIANTS" && slot.variantIds?.length
            ? variants.filter((v) => slot.variantIds!.includes(v.variantId))
            : variants;

        const variant = slot.variant || allowedVariants?.[0];
        initialSelections[slot.slotId] = {
          slotId: slot.slotId,
          variantId: variant?.variantId || "",
          size: "",
          isValid: false,
        };
      }
    });
    setSelections(initialSelections);
  }, [slots]);

  // --- Logic: Stock Checking ---
  const checkStock = async (
    slotId: string,
    productId: string,
    variantId: string,
    size: string,
  ) => {
    const key = `${slotId}-${variantId}-${size}`;
    if (stockStatus[key] !== undefined) return;

    setStockLoading((prev) => ({ ...prev, [key]: true }));
    try {
      const res = await axiosInstance.get(
        `/web/inventory?productId=${productId}&variantId=${variantId}&size=${size}`,
      );
      const data = res.data;
      setStockStatus((prev) => ({ ...prev, [key]: data.quantity || 0 }));
    } catch {
      setStockStatus((prev) => ({ ...prev, [key]: 0 }));
    } finally {
      setStockLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const preloadStockForSlot = async (slot: ComboSlot, variantId: string) => {
    if (!slot.product) return;
    const variants = slot.product.variants ?? [];
    const variant = variants.find((v) => v.variantId === variantId);
    if (!variant?.sizes) return;
    await Promise.all(
      variant.sizes.map((size) =>
        checkStock(slot.slotId, slot.productId, variantId, size),
      ),
    );
  };

  useEffect(() => {
    const slot = slots[activeSlotIndex];
    const selection = selections[slot?.slotId];
    if (slot && selection?.variantId) {
      preloadStockForSlot(slot, selection.variantId);
    }
  }, [activeSlotIndex, selections, slots]);

  const getStockForSize = (slotId: string, variantId: string, size: string) => {
    const key = `${slotId}-${variantId}-${size}`;
    const quantity = stockStatus[key];
    const loading = stockLoading[key];
    const isOutOfStock = quantity !== undefined && quantity <= 0;

    return { quantity, loading, isOutOfStock };
  };

  const getStockForSlot = (slotId: string) => {
    const selection = selections[slotId];
    if (!selection?.size) return null;
    const key = `${slotId}-${selection.variantId}-${selection.size}`;
    return {
      quantity: stockStatus[key],
      loading: stockLoading[key],
    };
  };

  const [bundleFeedback, setBundleFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [addedBundle, setAddedBundle] = useState(false);
  const bundleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bundleTimerRef.current !== null) {
        window.clearTimeout(bundleTimerRef.current);
      }
    };
  }, []);

  const showBundleFeedback = (kind: "success" | "error", text: string) => {
    if (bundleTimerRef.current !== null) {
      window.clearTimeout(bundleTimerRef.current);
    }
    setBundleFeedback({ kind, text });
    bundleTimerRef.current = window.setTimeout(() => {
      setBundleFeedback(null);
      bundleTimerRef.current = null;
    }, 2400);
  };

  // --- Handlers ---
  const handleSizeSelect = (slotId: string, size: string) => {
    const selection = selections[slotId];
    const slot = slots.find((s) => s.slotId === slotId);
    if (!selection || !slot) return;

    const stockInfo = getStockForSize(slotId, selection.variantId, size);
    if (stockInfo.isOutOfStock) {
      showBundleFeedback("error", `Size ${size} is out of stock`);
      return;
    }

    const bagQty = getBagQty(slot.productId, selection.variantId, size);
    if (stockInfo.quantity !== undefined && bagQty + 1 > stockInfo.quantity) {
      showBundleFeedback(
        "error",
        `Limit reached: ${bagQty} in bag and ${stockInfo.quantity} available.`,
      );
    } else {
      setBundleFeedback(null);
    }

    setSelections((prev) => ({
      ...prev,
      [slotId]: { ...prev[slotId], size, isValid: true },
    }));
  };

  const handleVariantSelect = (slotId: string, variantId: string) => {
    const slot = slots.find((s) => s.slotId === slotId);
    setBundleFeedback(null);
    setSelections((prev) => ({
      ...prev,
      [slotId]: { ...prev[slotId], variantId, size: "", isValid: false },
    }));
    if (slot) preloadStockForSlot(slot, variantId);
  };

  const allSelectionsValid = slots.every((slot) => {
    if (!slot.required) return true;
    return selections[slot.slotId]?.isValid;
  });

  const handleAddToBag = (): boolean => {
    if (!allSelectionsValid) {
      showBundleFeedback("error", "Please select sizes for all items");
      return false;
    }

    for (const slot of slots) {
      if (!slot.product) continue;
      const selection = selections[slot.slotId];
      if (!selection?.isValid && slot.required) {
        showBundleFeedback("error", `Please select a size for ${slot.label}`);
        return false;
      }
      if (!selection?.isValid) continue;

      const stockKey = `${slot.slotId}-${selection.variantId}-${selection.size}`;
      const stockQty = stockStatus[stockKey];
      const bagQty = getBagQty(
        slot.productId,
        selection.variantId,
        selection.size,
      );

      if (stockQty !== undefined && bagQty + 1 > stockQty) {
        showBundleFeedback(
          "error",
          `Cannot add bundle: "${slot.product.name}" (${selection.size}) limit reached.`,
        );
        return false;
      }
    }

    const round2 = (n: number) => Math.round(n * 100) / 100;
    const selectedSlots = slots.filter(
      (
        slot,
      ): slot is ComboSlot & {
        product: NonNullable<ComboSlot["product"]>;
      } => {
        if (!slot.product) return false;
        const sel = selections[slot.slotId];
        return Boolean(sel?.isValid);
      },
    );

    // Enforce combined stock across identical SKU+size picks in the same bundle (e.g. 2x same shoe)
    const pendingQtyBySkuSize = new Map<string, number>();
    for (const slot of selectedSlots) {
      const sel = selections[slot.slotId];
      const skuKey = `${slot.productId}:${sel.variantId}:${sel.size}`;
      const nextCount = (pendingQtyBySkuSize.get(skuKey) || 0) + 1;
      pendingQtyBySkuSize.set(skuKey, nextCount);
      const stockKey = `${slot.slotId}-${sel.variantId}-${sel.size}`;
      const stockQty = stockStatus[stockKey];
      const bagQty = getBagQty(slot.productId, sel.variantId, sel.size);
      if (stockQty !== undefined && bagQty + nextCount > stockQty) {
        showBundleFeedback(
          "error",
          `Only ${Math.max(0, stockQty - bagQty)} left for "${slot.product.name}" (${sel.size}).`,
        );
        return false;
      }
    }

    const groupGross = round2(
      selectedSlots.reduce((sum, s) => sum + s.product.sellingPrice, 0),
    );
    const targetNet = round2(Math.min(groupGross, combo.comboPrice));
    const totalGroupDiscount = round2(Math.max(0, groupGross - targetNet));
    let remainingDisc = totalGroupDiscount;

    const bagItemsToAdd: BagItem[] = selectedSlots.map((slot, index) => {
      const selection = selections[slot.slotId];
      const variant = (slot.product.variants ?? []).find(
        (v) => v.variantId === selection.variantId,
      );
      const lineGross = round2(slot.product.sellingPrice);
      let slotDiscount = 0;
      if (index === selectedSlots.length - 1) {
        slotDiscount = round2(Math.min(lineGross, Math.max(0, remainingDisc)));
      } else if (groupGross > 0) {
        const share = round2(totalGroupDiscount * (lineGross / groupGross));
        slotDiscount = Math.min(lineGross, Math.min(remainingDisc, Math.max(0, share)));
        remainingDisc = round2(remainingDisc - slotDiscount);
      }

      return {
        itemId: slot.productId,
        variantId: selection.variantId,
        variantName: variant?.variantName,
        size: selection.size,
        quantity: 1,
        price: lineGross,
        bPrice: slot.product.buyingPrice || 0,
        name: slot.product.name,
        thumbnail:
          variant?.images?.[0]?.url || slot.product.thumbnail?.url || "",
        discount: slotDiscount,
        itemType: "combo",
        maxQuantity: 10,
        comboId: combo.id,
        comboName: combo.name,
        isComboItem: true,
      };
    });

    dispatch(addMultipleToBag(bagItemsToAdd));
    setAddedBundle(true);
    showBundleFeedback("success", "Added bundle to bag");
    return true;
  };

  const handleBuyNow = () => {
    if (handleAddToBag()) {
      router.push("/checkout");
    }
  };

  const pricing = useMemo(() => {
    if (combo.type === "BOGO" && combo.buyQuantity && combo.getQuantity) {
      return {
        label: `Buy ${combo.buyQuantity}, Get ${combo.getQuantity} ${combo.getDiscount === 100 ? "FREE" : `at ${combo.getDiscount}% off`
          }`,
        savings: combo.savings,
      };
    }
    return { label: "Bundle Price", savings: combo.savings };
  }, [combo]);

  const activeSlot = slots[activeSlotIndex];
  const activeProduct = activeSlot?.product;
  const activeSelection = selections[activeSlot?.slotId];
  const activeVariant = (activeProduct?.variants ?? []).find(
    (v) => v.variantId === activeSelection?.variantId,
  );

  // Build sizeStock map for SizeGrid compatibility
  const activeSizeStock = useMemo(() => {
    if (!activeSlot || !activeSelection?.variantId || !activeVariant?.sizes)
      return {};
    const map: Record<string, number> = {};
    activeVariant.sizes.forEach((size) => {
      const key = `${activeSlot.slotId}-${activeSelection.variantId}-${size}`;
      map[size] = stockStatus[key] ?? -1; // -1 means loading
    });
    return map;
  }, [activeSlot, activeSelection, activeVariant, stockStatus]);

  const isStockLoading = useMemo(() => {
    if (!activeSlot || !activeSelection?.variantId || !activeVariant?.sizes)
      return false;
    return activeVariant.sizes.some((size) => {
      const key = `${activeSlot.slotId}-${activeSelection.variantId}-${size}`;
      return stockLoading[key];
    });
  }, [activeSlot, activeSelection, activeVariant, stockLoading]);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      {/* --- LEFT: VISUALS --- */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {/* Main Image */}
        <div className="relative aspect-square sm:aspect-[4/3] w-full max-h-[500px] bg-card border border-glass-border rounded-2xl overflow-hidden group">
          <AnimatePresence mode="wait">
            <motion.div
              key={
                activeVariant?.images?.[0]?.url || activeProduct?.thumbnail?.url
              }
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full"
            >
              {activeProduct?.thumbnail?.url ||
                activeVariant?.images?.[0]?.url ? (
                <Image
                  src={
                    activeVariant?.images?.[0]?.url ||
                    activeProduct?.thumbnail?.url ||
                    ""
                  }
                  alt={activeProduct?.name || "Bundle Item"}
                  fill
                  priority
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-8xl grayscale opacity-20">📦</span>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Tags */}
          <div className="absolute top-3 left-3 flex flex-col">
            <span className="font-mono bg-card border border-glass-border text-primary px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
              {combo.type === "BOGO" ? "Buy 1 Get 1" : "Bundle Deal"}
            </span>
          </div>

          <div className="absolute top-3 right-3 font-mono bg-accent text-accent-text px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
            Save Rs. {combo.savings.toLocaleString()}
          </div>

          {activeSlot?.isFreeUnit && (
            <div className="absolute bottom-3 left-3 font-mono bg-accent text-accent-text px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider animate-pulse">
              Free Item
            </div>
          )}
        </div>

        {/* Slot Thumbnails */}
        <div className="flex flex-wrap items-center gap-3">
          {slots.map((slot, idx) => {
            const isActive = idx === activeSlotIndex;
            const selection = selections[slot.slotId];
            const hasSize = selection?.isValid;

            return (
              <button
                type="button"
                key={slot.slotId}
                onClick={() => setActiveSlotIndex(idx)}
                className={`relative w-20 h-20 shrink-0 bg-card border-2 rounded-xl overflow-hidden transition-all p-0 cursor-pointer ${isActive
                    ? "border-accent hover:border-accent focus:border-accent"
                    : "border-glass-border hover:border-glass-border-hover"
                  } ${slot.isFreeUnit ? "ring-2 ring-accent ring-offset-2" : ""}`}
              >
                {slot.product?.thumbnail?.url && (
                  <Image
                    src={slot.product.thumbnail.url}
                    alt=""
                    fill
                    className="object-cover"
                  />
                )}

                {combo.items.length > 1 && (
                  <div className="absolute top-1 left-1 rounded bg-card border border-glass-border text-primary font-mono text-[9px] font-bold px-1.5 py-0.5">
                    #{idx + 1}
                  </div>
                )}

                {slot.isFreeUnit && (
                  <div className="absolute bottom-0 left-0 right-0 bg-accent text-accent-text text-[8px] font-bold uppercase text-center py-0.5">
                    Free
                  </div>
                )}

                {hasSize && (
                  <div className="absolute top-1 right-1 rounded bg-success text-accent-text p-0.5">
                    <IoCheckmark size={12} />
                  </div>
                )}

                {slot.required && !hasSize && !isActive && (
                  <div className="absolute top-1.5 right-1.5 rounded-full bg-error w-2 h-2" />
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop List View */}
        <div className="hidden lg:block border-t border-glass-border pt-4">
          <h3 className="font-mono font-bold uppercase tracking-widest text-xs text-secondary mb-4">
            Configuration ({slots.length} Items)
          </h3>
          <div className="space-y-2">
            {slots.map((slot, idx) => (
              <div
                key={slot.slotId}
                onClick={() => setActiveSlotIndex(idx)}
                className={`flex items-center gap-4 p-3 border cursor-pointer transition-colors rounded-xl ${idx === activeSlotIndex
                    ? "bg-accent text-accent-text border-accent"
                    : "bg-card text-primary border-glass-border hover:border-accent"
                  }`}
              >
                <div className="w-10 h-10 relative bg-surface border border-glass-border rounded-lg overflow-hidden shrink-0">
                  {slot.product?.thumbnail?.url && (
                    <Image
                      src={slot.product.thumbnail.url}
                      alt=""
                      fill
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm truncate">
                      {slot.label}
                    </span>
                    {slot.isFreeUnit && (
                      <span className="text-[9px] bg-card text-accent px-1.5 py-0.5 rounded font-bold uppercase">
                        Free
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-[10px] uppercase font-medium m-0 ${idx === activeSlotIndex ? "text-accent-text/80" : "text-secondary"
                      }`}
                  >
                    {selections[slot.slotId]?.isValid
                      ? `Selected: ${selections[slot.slotId].size}`
                      : "Select Size"}
                  </p>
                </div>
                {selections[slot.slotId]?.isValid && (
                  <IoCheckmark className={idx === activeSlotIndex ? "text-accent-text" : "text-success"} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- RIGHT: ACTIONS --- */}
      <div className="lg:col-span-6 relative">
        <div className="lg:sticky lg:top-36 flex flex-col gap-5">
          {/* Header */}
          <header>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-[10px] font-bold tracking-widest bg-surface border border-glass-border text-accent px-2.5 py-1 rounded-md uppercase">
                {pricing.label}
              </span>
            </div>

            <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-primary leading-[1.05]">
              {combo.name}
            </h1>

            {combo.description && (
              <p className="text-secondary font-medium text-sm mt-3 leading-relaxed">
                {combo.description}
              </p>
            )}

            <div className="flex flex-wrap items-baseline gap-3 mt-5">
              <span className="text-3xl font-display font-bold tracking-tight text-primary">
                Rs. {combo.comboPrice.toLocaleString()}
              </span>
              <span className="text-lg font-medium text-muted line-through">
                Rs. {combo.originalPrice.toLocaleString()}
              </span>
              <span className="bg-accent text-accent-text font-mono text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">
                Save Rs. {pricing.savings.toLocaleString()}
              </span>
            </div>

            {/* Value Props */}
            <div className="flex gap-4 mt-6 border-y border-glass-border py-3">
              <div className="flex items-center gap-2">
                <FaTruckFast className="text-secondary" size={14} />
                <span className="text-[11px] font-semibold text-primary">
                  Standard Shipping 2-3 Days
                </span>
              </div>
              <div className="flex items-center gap-2">
                <FaArrowRotateLeft className="text-secondary" size={14} />
                <span className="text-[11px] font-semibold text-primary">
                  Size Exchange
                </span>
              </div>
            </div>
          </header>

          {/* Active Slot Controller */}
          {activeSlot && activeProduct && (
            <div
              className={`border p-5 rounded-2xl ${activeSlot.isFreeUnit
                  ? "border-accent bg-accent/5"
                  : "border-glass-border bg-card"
                }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-secondary block mb-1">
                    Selection {activeSlotIndex + 1} of {slots.length}
                  </span>
                  <h3 className="text-sm font-bold text-primary m-0">
                    {activeProduct.name}
                  </h3>
                </div>
                {/* Variant Swatches */}
                {(() => {
                  const variants = activeProduct.variants ?? [];
                  const allowedVariants =
                    activeSlot.variantMode === "SPECIFIC_VARIANTS" &&
                      activeSlot.variantIds?.length
                      ? variants.filter((v) =>
                        activeSlot.variantIds!.includes(v.variantId),
                      )
                      : variants;

                  if (allowedVariants.length <= 1) return null;

                  return (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {allowedVariants.map((v) => (
                        <button
                          type="button"
                          key={v.variantId}
                          title={formatVariantName(v.variantName)}
                          aria-label={formatVariantName(v.variantName) || "Product option"}
                          aria-pressed={activeSelection?.variantId === v.variantId}
                          onClick={() =>
                            handleVariantSelect(activeSlot.slotId, v.variantId)
                          }
                          className={`relative w-12 h-12 shrink-0 border-2 rounded-lg overflow-hidden p-0 bg-card transition-all cursor-pointer ${activeSelection?.variantId === v.variantId
                              ? "border-accent ring-1 ring-accent"
                              : "border-glass-border hover:border-glass-border-hover"
                            }`}
                        >
                          <Image
                            src={v.images?.[0]?.url || activeProduct.thumbnail?.url || ""}
                            alt={formatVariantName(v.variantName) || activeProduct.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Size Grid */}
              {activeVariant?.sizes && activeVariant.sizes.length > 0 ? (
                <SizeGrid
                  sizes={activeVariant.sizes}
                  selectedSize={activeSelection?.size || ""}
                  onSelectSize={(size) =>
                    handleSizeSelect(activeSlot.slotId, size)
                  }
                  stockMap={activeSizeStock}
                  stockLoading={isStockLoading}
                />
              ) : (
                <p className="text-xs text-error font-bold uppercase">
                  Please select a color
                </p>
              )}

              {/* Stock Status */}
              {activeSelection?.size && (
                <div className="mt-3 text-[10px] font-bold uppercase tracking-widest">
                  {(() => {
                    const stock = getStockForSlot(activeSlot.slotId);
                    const bagQty = getBagQty(
                      activeSlot.productId,
                      activeSelection.variantId,
                      activeSelection.size,
                    );

                    if (stock?.quantity !== undefined) {
                      if (stock.quantity <= 0)
                        return <span className="text-error">Sold Out</span>;

                      if (bagQty + 1 > stock.quantity) {
                        return (
                          <span className="text-warning">
                            Limit Reached ({bagQty} in bag)
                          </span>
                        );
                      }

                      return (
                        <span className="text-success">
                          {stock.quantity} In Stock
                        </span>
                      );
                    }
                    return null;
                  })()}
                </div>
              )}

              {/* Next Button */}
              {activeSlotIndex < slots.length - 1 &&
                activeSelection?.isValid && (
                  <button
                    type="button"
                    onClick={() => setActiveSlotIndex(activeSlotIndex + 1)}
                    className="w-full mt-4 inline-flex items-center justify-center gap-2 py-2.5 bg-surface hover:bg-accent hover:text-accent-text text-primary text-xs font-semibold rounded-[10px] transition-colors border border-glass-border cursor-pointer"
                  >
                    <span>Next Item</span>
                    <IoChevronForward size={14} className="shrink-0" />
                  </button>
                )}
            </div>
          )}

          {/* Progress Bar */}
          <div className="w-full bg-surface-2 h-1 rounded-full overflow-hidden">
            <div
              className="bg-accent h-1 transition-all duration-300"
              style={{
                width: `${(slots.filter((s) => selections[s.slotId]?.isValid).length /
                    slots.length) *
                  100
                  }%`,
              }}
            />
          </div>

          {/* Main Actions */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleAddToBag}
              disabled={!allSelectionsValid}
              className={`commerce-primary w-full h-12 ${bundleFeedback?.kind === "success" ? "is-added" : ""}`}
            >
              {bundleFeedback?.kind === "success" ? (
                <>
                  <IoCheckmark size={18} className="shrink-0" />
                  <span>{bundleFeedback.text}</span>
                </>
              ) : allSelectionsValid ? (
                "Add Bundle to Bag"
              ) : (
                "Complete Selection"
              )}
            </button>

            {(bundleFeedback || addedBundle) && (
              <p
                className={`commerce-product-hint mb-1 ${bundleFeedback?.kind === "error" ? "is-error" : "is-success"}`}
                role={bundleFeedback?.kind === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                {bundleFeedback
                  ? bundleFeedback.text
                  : "Bundle added to your bag."}
                {addedBundle && bundleFeedback?.kind !== "error" && (
                  <>
                    {" "}
                    ·{" "}
                    <Link
                      href="/cart"
                      className="underline underline-offset-4 text-primary font-semibold"
                    >
                      View bag
                    </Link>
                  </>
                )}
              </p>
            )}

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!allSelectionsValid}
              className="commerce-secondary w-full h-12"
            >
              Buy Now
            </button>

            <div className="flex justify-center pt-2">
              <a
                href={getWhatsAppUrl(`Help with ${combo.name}`)}
                target="_blank"
                className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted hover:text-success transition-colors"
              >
                <FaWhatsapp size={14} /> Need sizing help? Chat with us
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ComboHero;
