import React, { useRef } from "react";
import ItemCard from "@/components/ItemCard";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import "swiper/css";
import { Product } from "@/interfaces/Product";

const SimilarProducts = ({ items }: { items: Product[] }) => {
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  if (items.length === 0) return null;

  return (
    <section className="w-full max-w-content mx-auto py-6 md:py-16 px-4 md:px-12">
      <div className="flex justify-between items-end mb-4 md:mb-8">
        <h2 className="text-xl md:text-2xl font-display font-black uppercase tracking-tighter text-primary-dark">
          You Might Also Like
        </h2>

        <div className="flex gap-3">
          <button
            ref={prevRef}
            className="w-10 h-10 rounded-[10px] border border-glass-border bg-card flex items-center justify-center text-primary hover:border-accent hover:text-accent transition-colors cursor-pointer"
          >
            <IoChevronBack size={18} />
          </button>
          <button
            ref={nextRef}
            className="w-10 h-10 rounded-[10px] border border-glass-border bg-card flex items-center justify-center text-primary hover:border-accent hover:text-accent transition-colors cursor-pointer"
          >
            <IoChevronForward size={18} />
          </button>
        </div>
      </div>
      <div className="relative mt-6 md:mt-0">
        <Swiper
          modules={[Navigation]}
          onInit={(s) => {
            if (
              s.params.navigation &&
              typeof s.params.navigation !== "boolean"
            ) {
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
          {items.map((item) => (
            <SwiperSlide key={item.id}>
              <ItemCard item={item} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
};

export default SimilarProducts;
