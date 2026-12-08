import { formatVariantName } from "@/utils/formatting";

import React, { useState, useEffect, useRef } from "react";
import Link from "@/src/compat/Link";
import { ArrowRight, Check, Heart, Minus, Plus, Truck, RotateCcw } from "lucide-react";
import Spinner from "@/components/Spinner";
import Image from "@/src/compat/Image";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import { useDispatch, useSelector } from "react-redux";

import { AppDispatch, RootState } from "@/redux/store";
import { addToBag } from "@/redux/bagSlice/bagSlice";
import {
  toggleWishlist,
  hydrateWishlist,
  WishlistItem,
} from "@/redux/wishlistSlice/wishlistSlice";
import { Product } from "@/interfaces/Product";
import { ProductVariant } from "@/interfaces/ProductVariant";
import { KOKOLogo } from "@/assets/images";
import SizeGuideDialog from "@/components/SizeGuideDialog";
import { usePromotionsContext } from "@/components/PromotionsProvider";
import {
  calculateFinalPrice,
  getOriginalPrice,
  getDiscountType,
  getDiscountColorClass,
  resolveVariantSoldOutState,
} from "@/utils/pricing";
import ShareButtons from "@/components/ShareButtons";
import SizeGrid from "@/components/SizeGrid";
import axiosInstance from "@/actions/axiosInstance";

const ProductHero = ({
  item,
  initialVariantId,
}: {
  item: Product;
  initialVariantId?: string;
}) => {
  const dispatch: AppDispatch = useDispatch();
  const bagItems = useSelector((state: RootState) => state.bag.bag);
  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const { getPromotionForProduct } = usePromotionsContext();

  useEffect(() => {
    dispatch(hydrateWishlist());
  }, [dispatch]);

  const initialVariant =
    (initialVariantId &&
      item.variants?.find((v) => v.variantId === initialVariantId)) ||
    item.variants?.[0] || {
      id: "",
      variantId: "",
      variantName: "",
      images: [],
      sizes: [],
      status: false,
    };
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(initialVariant);
  const [selectedImage, setSelectedImage] = useState(initialVariant.images?.[0] || item.thumbnail);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [addedToBagFeedback, setAddedToBagFeedback] = useState(false);
  const [buttonFeedback, setButtonFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const [sizeStock, setSizeStock] = useState<Record<string, number>>({});
  const [variantStockMap, setVariantStockMap] = useState<Record<string, Record<string, number>>>({});

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showLocalizedFeedback = (kind: "success" | "error", text: string) => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setButtonFeedback({ kind, text });
    feedbackTimerRef.current = window.setTimeout(() => {
      setButtonFeedback(null);
      feedbackTimerRef.current = null;
    }, 2400);
  };
  const [stockLoading, setStockLoading] = useState(Boolean(initialVariant.variantId && initialVariant.sizes?.length));
  const [stockError, setStockError] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  const activePromo = getPromotionForProduct(
    item.id,
    selectedVariant.variantId,
    item.category,
    item.brand,
  );

  const discountedPrice = calculateFinalPrice(item, activePromo);
  const originalPrice = getOriginalPrice(item);
  const discountType = getDiscountType(item, activePromo);
  const discountColorClass = getDiscountColorClass(discountType);

  useEffect(() => {
    const variants = item.variants || [];
    if (!variants.length) return;
    const controller = new AbortController();
    Promise.allSettled(
      variants
        .filter((v) => v.variantId && v.sizes?.length)
        .map(async (v) => {
          const params = new URLSearchParams({
            productId: item.id,
            variantId: v.variantId,
            sizes: v.sizes.join(","),
          });
          const res = await axiosInstance.get(`/web/inventory/batch?${params}`, {
            signal: controller.signal,
          });
          return { variantId: v.variantId, stock: (res.data?.stock || {}) as Record<string, number> };
        }),
    ).then((results) => {
      if (controller.signal.aborted) return;
      const next: Record<string, Record<string, number>> = {};
      for (const r of results) {
        if (r.status === "fulfilled") {
          next[r.value.variantId] = r.value.stock;
        }
      }
      if (Object.keys(next).length > 0) {
        setVariantStockMap((prev) => ({ ...prev, ...next }));
      }
    });
    return () => controller.abort();
  }, [item.id, item.variants]);

  useEffect(() => {
    if (!selectedVariant.variantId || !selectedVariant.sizes?.length) {
      return;
    }
    const cached = variantStockMap[selectedVariant.variantId];
    if (cached) {
      setSizeStock(cached);
      setStockLoading(false);
      setStockError(false);
      return;
    }
    const controller = new AbortController();
    const params = new URLSearchParams({
      productId: item.id,
      variantId: selectedVariant.variantId,
      sizes: selectedVariant.sizes.join(","),
    });
    axiosInstance
      .get(`/web/inventory/batch?${params}`, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          const stock = res.data.stock || {};
          setSizeStock(stock);
          setVariantStockMap((prev) => ({ ...prev, [selectedVariant.variantId]: stock }));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setStockError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setStockLoading(false);
      });
    return () => controller.abort();
  }, [selectedVariant.variantId, selectedVariant.sizes, item.id, variantStockMap]);

  const availableStock = selectedSize ? sizeStock[selectedSize] ?? 0 : 0;
  const bagQty =
    bagItems.find(
      (b) =>
        b.itemId === item.id &&
        b.variantId === selectedVariant.variantId &&
        b.size === selectedSize,
    )?.quantity || 0;
  const isLimitReached =
    selectedSize !== "" && availableStock > 0 && bagQty + qty > availableStock;

  const isInWishlist = wishlistItems.some(
    (w) => w.productId === item.id && w.variantId === selectedVariant.variantId,
  );

  const handleToggleWishlist = () => {
    const wishlistItem: WishlistItem = {
      productId: item.id,
      variantId: selectedVariant.variantId,
      name: item.name,
      thumbnail: selectedVariant.images?.[0]?.url || item.thumbnail?.url || "/collection-placeholder.png",
      price: discountedPrice || item.sellingPrice,
      addedAt: new Date().toISOString(),
    };
    dispatch(toggleWishlist(wishlistItem));
  };

  const handleVariantChange = (variant: ProductVariant) => {
    // A repeated tap must preserve the loaded stock, selected size and quantity.
    if (variant.variantId === selectedVariant.variantId) return;
    const cached = variantStockMap[variant.variantId];
    setSelectedVariant(variant);
    setSelectedImage(variant.images?.[0] || item.thumbnail);
    setSelectedSize("");
    setQty(1);
    setAddedToBagFeedback(false);
    setButtonFeedback(null);
    setSizeStock(cached || {});
    setStockLoading(!cached && Boolean(variant.variantId && variant.sizes?.length));
    setStockError(false);
  };

  const handleAddToBag = () => {
    if (!selectedSize) {
      showLocalizedFeedback("error", "Please select a size first");
      return;
    }
    if (stockLoading || stockError || qty + bagQty > availableStock) {
      showLocalizedFeedback("error", "Choose an available size and quantity");
      return;
    }
    const addedCount = qty;
    const discountPercent = Number(item.discount) || 0;
    const productDiscount =
      Math.round(((discountPercent / 100) * item.sellingPrice * qty) / 10) * 10;
    dispatch(
      addToBag({
        itemId: item.id,
        variantId: selectedVariant.variantId,
        size: selectedSize,
        quantity: qty,
        price: item.sellingPrice,
        bPrice: item.buyingPrice || 0,
        name: item.name,
        thumbnail: selectedVariant.images?.[0]?.url || item.thumbnail?.url || "/collection-placeholder.png",
        itemType: "product",
        variantName: selectedVariant.variantName,
        discount: productDiscount,
        maxQuantity: Math.min(10, availableStock),
        category: item.category || "",
        brand: item.brand || "",
        weight: item.weight || 1000,
      }),
    );
    showLocalizedFeedback(
      "success",
      `Added ${addedCount} item${addedCount > 1 ? "s" : ""} to bag`,
    );
    setAddedToBagFeedback(true);
    setQty(1);
  };

  const rawImages = selectedVariant.images?.length ? selectedVariant.images : [item.thumbnail];
  const galleryImages = rawImages.filter(
    (img): img is NonNullable<typeof img> => Boolean(img?.url),
  );
  const sizes = selectedVariant.sizes || [];
  const canAdd = !!selectedSize && !stockLoading && !stockError && availableStock > 0 && !isLimitReached;
  const isProductSoldOut = resolveVariantSoldOutState({
    inStock: item.inStock,
    sizes,
    sizeStock,
    stockLoading,
    stockError,
  });
  const selectionHint = stockError
    ? null
    : isProductSoldOut
    ? "This option is currently sold out."
    : selectedSize
    ? availableStock <= 0
      ? "This size is currently sold out."
      : bagQty >= availableStock
      ? "Maximum available stock for this size is already in your bag."
      : isLimitReached
      ? "This quantity exceeds the stock available for your size."
      : `Size ${selectedSize} selected. Ready to add to your bag.`
    : "Select an available size to add this item to your bag.";
  return <section className="commerce-product-detail">
    <div className="commerce-product-gallery"><div className={`commerce-product-main-image ${isProductSoldOut?"is-sold-out":""}`}><Image src={selectedImage?.url || item.thumbnail?.url || "/collection-placeholder.png"} alt={item.name} fill preload sizes="(max-width:900px) 100vw, 58vw"/>{isProductSoldOut ? <div className="commerce-sold-out-bar">Sold out</div> : item.isNewArrival && <span className="commerce-product-badge">Just landed</span>}</div>{galleryImages.length > 1 && <div className="commerce-product-thumbnails" role="group" aria-label="Product images">{galleryImages.map((image,index)=><button type="button" key={`${image.url}-${index}`} onClick={()=>setSelectedImage(image)} aria-label={`View image ${index+1} of ${item.name}`} aria-pressed={selectedImage?.url===image.url}><Image src={image.url||"/collection-placeholder.png"} alt={`${item.name}, view ${index+1}`} fill sizes="90px"/></button>)}</div>}</div>
    <div className="commerce-product-info"><p className="sport-eyebrow">{item.brand?.replaceAll("-"," ")||"THE neverbe. COLLECTION"}</p><h1>{item.name}</h1><p className="commerce-product-category">{item.category?.replaceAll("-"," ")}</p><div className={`commerce-product-price ${isProductSoldOut ? "is-sold-out" : discountType === "item" ? "has-item-discount has-discount" : discountType === "promotion" ? "has-promo-discount" : ""}`}><strong className={isProductSoldOut ? "text-muted" : discountColorClass}>LKR {discountedPrice.toLocaleString("en-LK")}</strong>{!isProductSoldOut && originalPrice>discountedPrice&&<del>LKR {originalPrice.toLocaleString("en-LK")}</del>}</div>{!isProductSoldOut && discountedPrice>0&&<div className="commerce-product-koko" aria-label={`or 3 installments of LKR ${Math.round(discountedPrice/3).toLocaleString("en-LK")} with Koko`}><span>or 3 interest-free payments of <strong>LKR {Math.round(discountedPrice/3).toLocaleString("en-LK")}</strong> with</span><Image src={KOKOLogo} alt="Koko" width={38} height={17} className="commerce-koko-logo"/></div>}{!isProductSoldOut && activePromo&&<div className="commerce-product-promo">{activePromo.name}</div>}
    <div className="commerce-product-selection"><div className="commerce-label-row"><h2>Choose your colour</h2><span>{formatVariantName(selectedVariant.variantName)}</span></div><div className="commerce-product-variants">{item.variants?.map(variant=>{const vSizes=variant.sizes||[];const cached=variantStockMap[variant.variantId];const isVariantSoldOut=vSizes.length===0||(cached?resolveVariantSoldOutState({inStock:item.inStock,sizes:vSizes,sizeStock:cached,stockLoading:false,stockError:false}):variant.variantId===selectedVariant.variantId&&isProductSoldOut);const vName=formatVariantName(variant.variantName);return <button key={variant.variantId} type="button" className={isVariantSoldOut?"is-sold-out":undefined} title={isVariantSoldOut?`${vName} (Sold out)`:vName} aria-label={`${vName||"Product option"}${isVariantSoldOut?", sold out":""}`} aria-pressed={selectedVariant.variantId===variant.variantId} onClick={()=>handleVariantChange(variant)}><Image src={variant.images?.[0]?.url||item.thumbnail?.url||"/collection-placeholder.png"} alt={vName||item.name} fill sizes="64px"/></button>;})}</div></div>
    <div className="commerce-product-selection"><div className="commerce-label-row"><h2>Select size</h2><button type="button" onClick={()=>setShowSizeGuide(true)}>Size guide</button></div><SizeGrid sizes={sizes} selectedSize={selectedSize} onSelectSize={size=>{setSelectedSize(size);setQty(1);setAddedToBagFeedback(false);setButtonFeedback(null);}} stockMap={sizeStock} stockLoading={stockLoading} disabled={stockError}/>{stockLoading&&<div className="commerce-stock-loading"><Spinner/></div>}{stockError&&<p className="commerce-error" role="alert">Availability couldn’t be checked. Please refresh or contact us before ordering.</p>}{!sizes.length&&<p className="commerce-muted">This option is currently unavailable.</p>}</div>
    <div className="commerce-label-row"><h2>Quantity</h2><div className="commerce-quantity"><button type="button" aria-label="Decrease quantity" disabled={qty<=1} onClick={()=>setQty(n=>Math.max(1,n-1))}><Minus size={15}/></button><span>{qty}</span><button type="button" aria-label="Increase quantity" disabled={!selectedSize||qty>=Math.min(10,availableStock-bagQty)} onClick={()=>setQty(n=>Math.min(10,availableStock-bagQty,n+1))}><Plus size={15}/></button></div></div>
    <div className="commerce-product-buy"><button type="button" className={`commerce-primary ${buttonFeedback?.kind==="success"?"is-added":""}`} disabled={!canAdd} onClick={handleAddToBag}>{buttonFeedback?.kind==="success"?<><Check size={18}/> {buttonFeedback.text}</>:isProductSoldOut?<>Sold out</>:<>Add to bag <ArrowRight size={18}/></>}</button><button type="button" className="commerce-save" aria-label={isInWishlist?"Remove from favourites":"Save to favourites"} aria-pressed={isInWishlist} onClick={handleToggleWishlist}><Heart size={21} fill={isInWishlist?"currentColor":"none"}/></button></div>
    {(buttonFeedback || selectionHint)&&<p className={`commerce-product-hint ${buttonFeedback?.kind==="error"?"is-error":buttonFeedback?.kind==="success"?"is-success":""}`} role={buttonFeedback?.kind==="error"?"alert":"status"} aria-live="polite">{buttonFeedback ? buttonFeedback.text : selectionHint}{addedToBagFeedback && buttonFeedback?.kind!=="error" && <> {" "}· <Link href="/cart" className="underline underline-offset-4 text-primary font-semibold">View bag</Link></>}</p>}
    <div className="commerce-product-benefits"><span><Truck size={18}/> Delivery across Sri Lanka</span><span><RotateCcw size={18}/><Link href="/policies/shipping-return-policy">Delivery & exchange policy</Link></span></div>
    <details className="commerce-product-accordion" open><summary>The details</summary><div className="commerce-prose"><ReactMarkdown rehypePlugins={[rehypeRaw]}>{item.description||"Explore your new everyday essential. Contact our team if you need help choosing the right fit."}</ReactMarkdown></div></details><details className="commerce-product-accordion"><summary>Delivery & payment</summary><p>Prices are in Sri Lankan rupees. Delivery fees and available payment options are confirmed at checkout.</p><Link href="/policies/shipping-return-policy">Read our delivery and return policy</Link></details><div className="commerce-product-share"><ShareButtons title={item.name} url={`/collections/products/${item.id}`} /><Link href="/contact">Need help choosing?</Link></div>
    </div><SizeGuideDialog isOpen={showSizeGuide} onClose={()=>setShowSizeGuide(false)}/>
  </section>;
};
export default ProductHero;
