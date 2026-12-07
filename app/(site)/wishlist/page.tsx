import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/redux/store";
import {
  hydrateWishlist,
  removeFromWishlist,
} from "@/redux/wishlistSlice/wishlistSlice";
import Link from "@/src/compat/Link";
import Image from "@/src/compat/Image";
import { useDocumentHead } from "@/src/compat/seo";
import { resolveRouteSeo } from "@/utils/routeSeo";
import { IoHeartDislike, IoTrashOutline } from "react-icons/io5";
import { motion, AnimatePresence } from "framer-motion";
import { Row, Col } from "antd";

const WishlistPage = () => {
  useDocumentHead(resolveRouteSeo("/wishlist"));
  const dispatch: AppDispatch = useDispatch();
  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);

  useEffect(() => {
    dispatch(hydrateWishlist());
  }, [dispatch]);

  const handleRemove = (productId: string, variantId: string) => {
    dispatch(removeFromWishlist({ productId, variantId }));
  };

  return (
    <div className="w-full min-h-screen bg-void text-primary py-12 md:py-16">
      {/* Header */}
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 mb-10">
        <span className="v2-section-label mb-2">SAVED FAVORITES</span>
        <h1 className="v2-section-title text-[clamp(2.5rem,6vw,4.5rem)] font-black uppercase tracking-tight text-primary mb-2">
          Your Wishlist
        </h1>
        <p className="text-[15px] font-medium text-secondary m-0">
          {wishlistItems.length > 0
            ? `${wishlistItems.length} saved ${
                wishlistItems.length === 1 ? "item" : "items"
              }`
            : "Save your favorites to shop later."}
        </p>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        {wishlistItems.length === 0 ? (
          /* Empty State */
          <div className="py-12 md:py-20 text-center max-w-xl mx-auto flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-glass text-accent border border-glass-border flex items-center justify-center mx-auto mb-6">
              <IoHeartDislike size={36} />
            </div>
            <h2 className="text-2xl md:text-3xl font-black uppercase text-primary mb-2">
              Your Wishlist Is Empty
            </h2>
            <p className="text-xs md:text-sm font-medium text-secondary mb-8 m-0 max-w-sm">
              Browse our collection and save your favorite items.
            </p>
            <Link
              href="/collections/products"
              className="commerce-primary"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          /* Wishlist Grid */
          <Row gutter={[16, 24]}>
            <AnimatePresence>
              {wishlistItems.map((item) => (
                <Col
                  key={`${item.productId}-${item.variantId}`}
                  xs={12}
                  md={8}
                  lg={6}
                >
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="v2-glass rounded-2xl p-3 border border-glass-border hover:border-glass-border-hover transition-all group relative flex flex-col justify-between h-full"
                  >
                    <div>
                      {/* Image Container */}
                      <Link href={`/collections/products/${item.productId}`}>
                        <div className="relative aspect-square bg-surface overflow-hidden rounded-xl mb-3">
                          <Image
                            src={item.thumbnail || "/collection-placeholder.png"}
                            alt={item.name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                      </Link>

                      {/* Details */}
                      <div className="px-1 mb-4">
                        <span className="text-[9px] font-black uppercase tracking-wider text-muted block mb-1">
                          {"Saved item"}
                        </span>
                        <Link href={`/collections/products/${item.productId}`}>
                          <h3 className="text-xs font-black text-primary uppercase tracking-tight line-clamp-2 hover:text-accent transition-colors m-0 mb-2">
                            {item.name}
                          </h3>
                        </Link>
                        <span className="text-xs font-black text-accent">
                          LKR {item.price?.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2 border-t border-glass-border">
                      <Link
                        href={`/collections/products/${item.productId}`}
                        className="flex-1 py-2.5 rounded-[10px] bg-accent text-accent-text font-semibold text-xs text-center hover:bg-accent-dim transition-colors"
                      >
                        View Product
                      </Link>
                      <button
                        onClick={() => handleRemove(item.productId, item.variantId)}
                        className="w-10 h-10 rounded-[10px] bg-surface hover:bg-error/10 text-secondary hover:text-error border border-glass-border flex items-center justify-center transition-colors cursor-pointer"
                        aria-label="Remove item"
                      >
                        <IoTrashOutline size={16} />
                      </button>
                    </div>
                  </motion.div>
                </Col>
              ))}
            </AnimatePresence>
          </Row>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;
