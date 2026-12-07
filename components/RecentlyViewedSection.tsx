import React, { useRef } from "react";
import { useRecentlyViewed } from "@/components/RecentlyViewedProvider";
import ItemCard from "@/components/ItemCard";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import "swiper/css";

interface RecentlyViewedSectionProps {
  currentProductId?: string;
}

/**
 * RecentlyViewedSection - NEVERBE Brand Style
 * A technical, clean history slider with brand-aligned typography and motion.
 */
const RecentlyViewedSection: React.FC<RecentlyViewedSectionProps> = ({
  currentProductId,
}) => {
  const { recentlyViewed } = useRecentlyViewed();
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const displayItems = currentProductId
    ? recentlyViewed.filter((p) => p.id !== currentProductId)
    : recentlyViewed;

  if (displayItems.length === 0) return null;

  return (
    <section className="w-full max-w-content mx-auto py-6 md:py-16 px-4 md:px-12">
      <div className="flex justify-between items-end mb-4 md:mb-8">
        <h2 className="text-xl md:text-2xl font-display font-black uppercase tracking-tighter text-primary-dark">
          Recently Viewed
        </h2>

        <div className="flex gap-2">
          <button
            ref={prevRef}
            className="w-10 h-10 rounded-[10px] border border-glass-border bg-card flex items-center justify-center text-primary hover:border-accent hover:text-accent transition-colors cursor-pointer"
            aria-label="Previous items"
          >
            <IoChevronBack size={18} />
          </button>
          <button
            ref={nextRef}
            className="w-10 h-10 rounded-[10px] border border-glass-border bg-card flex items-center justify-center text-primary hover:border-accent hover:text-accent transition-colors cursor-pointer"
            aria-label="Next items"
          >
            <IoChevronForward size={18} />
          </button>
        </div>
      </div>

      <Swiper
        modules={[Navigation]}
        onInit={(s) => {
          if (s.params.navigation && typeof s.params.navigation !== "boolean") {
            s.params.navigation.prevEl = prevRef.current;
            s.params.navigation.nextEl = nextRef.current;
            s.navigation.init();
            s.navigation.update();
          }
        }}
        spaceBetween={16}
        slidesPerView={1.3}
        breakpoints={{
          768: { slidesPerView: 3.2 },
          1280: { slidesPerView: 4.2 },
        }}
        className="overflow-visible!"
      >
        {displayItems.map((product) => (
          <SwiperSlide key={product.id}>
            <ItemCard item={product} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
};

export default RecentlyViewedSection;
