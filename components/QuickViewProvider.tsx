import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { Product } from "@/interfaces/Product";
import dynamic from "@/src/compat/dynamic";
import { usePathname } from "@/src/compat/navigation";
const QuickViewModal = dynamic(() => import("@/components/QuickViewModal"), {
  ssr: false,
});
import { useRecentlyViewed } from "@/components/RecentlyViewedProvider";

interface QuickViewContextType {
  openQuickView: (product: Product, variantId?: string) => void;
  closeQuickView: () => void;
}

const QuickViewContext = createContext<QuickViewContextType | null>(null);

export const useQuickView = () => {
  const context = useContext(QuickViewContext);
  if (!context) {
    throw new Error("useQuickView must be used within a QuickViewProvider");
  }
  return context;
};

export const QuickViewProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [initialVariantId, setInitialVariantId] = useState<string | undefined>(
    undefined,
  );
  const [sessionKey, setSessionKey] = useState(0);

  const { addToRecentlyViewed } = useRecentlyViewed();

  const openQuickView = useCallback(
    (selectedProduct: Product, variantId?: string) => {
      setProduct(selectedProduct);
      setInitialVariantId(variantId);
      setSessionKey((prev) => prev + 1);
      setIsOpen(true);
      addToRecentlyViewed(selectedProduct);
    },
    [addToRecentlyViewed],
  );

  const closeQuickView = useCallback(() => {
    setIsOpen(false);
    // Retain the product while the dialog exits; the next open replaces it.
  }, []);

  useEffect(() => {
    closeQuickView();
  }, [pathname, closeQuickView]);

  const contextValue = React.useMemo(
    () => ({ openQuickView, closeQuickView }),
    [openQuickView, closeQuickView],
  );

  return (
    <QuickViewContext.Provider value={contextValue}>
      {children}
      {product && (
        <QuickViewModal
          isOpen={isOpen}
          onClose={closeQuickView}
          product={product}
          initialVariantId={initialVariantId}
          sessionKey={sessionKey}
        />
      )}
    </QuickViewContext.Provider>
  );
};

export default QuickViewProvider;
