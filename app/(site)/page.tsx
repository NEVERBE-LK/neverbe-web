import { useEffect, useState, useMemo } from "react";
import Image from "@/src/compat/Image";
import Link from "@/src/compat/Link";
import { ArrowUpRight, Truck, CreditCard, MapPin } from "lucide-react";
import Hero from "./components/Hero";
import ProductShowcase from "./components/ProductShowcase";
import SEOContent from "./components/SEOContent";
import ShopByCategory from "@/components/ShopByCategory";
import { getRecentItems, getHotProducts } from "@/actions/productAction";
import {
  getStorefrontMedia,
  type StorefrontMediaItem,
} from "@/actions/storefrontMediaAction";
import { useDocumentHead } from "@/src/compat/seo";
import { resolveRouteSeo } from "@/utils/routeSeo";
import type { Product } from "@/interfaces/Product";

export default function Home() {
  useDocumentHead(resolveRouteSeo("/"));

  const [arrivals, setArrivals] = useState<Product[]>([]);
  const [hotItems, setHotItems] = useState<Product[]>([]);
  const [storefrontMedia, setStorefrontMedia] = useState<StorefrontMediaItem[]>([]);
  const [mediaLoaded, setMediaLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getRecentItems(8).catch(() => []),
      getHotProducts().catch(() => []),
      getStorefrontMedia().catch(() => []),
    ]).then(([a, h, media]) => {
      if (!active) return;
      setArrivals(a);
      setHotItems(h);
      setStorefrontMedia(media);
      setMediaLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const heroMedia = useMemo(
    () => storefrontMedia.filter((m) => m.slot === "hero_slide" || m.slot === "banner"),
    [storefrontMedia],
  );
  const categoryCards = useMemo(
    () => storefrontMedia.filter((m) => m.slot === "category_card"),
    [storefrontMedia],
  );
  const editorialFeature = useMemo(
    () => storefrontMedia.find((m) => m.slot === "editorial_feature") || null,
    [storefrontMedia],
  );

  return (
    <div className="sport-home">
      <Hero mediaSlides={heroMedia} loaded={mediaLoaded} />
      <div className="sport-benefits">
        <span>
          <Truck size={18} /> Delivered across Sri Lanka
        </span>
        <span>
          <CreditCard size={18} /> Cash on delivery &amp; Koko 3x
        </span>
        <span>
          <MapPin size={18} /> Colombo · Delgoda Studio
        </span>
      </div>
      <ShopByCategory />
      {(categoryCards.length > 0 || !mediaLoaded) && (
        <section
          id="discover"
          className="sport-section"
          aria-labelledby="discover-heading"
        >
          <div className="sport-section-heading">
            <div>
              <p className="sport-eyebrow">CURATED ARCHIVE</p>
              <h2 id="discover-heading">Built for your daily rotation.</h2>
            </div>
            <span className="sport-section-note">
              Footwear &amp; apparel curated in Colombo.
            </span>
          </div>
          <div className="sport-categories">
            {categoryCards.length > 0
              ? categoryCards.map((card) => (
                  <Link
                    key={card.id}
                    href={card.ctaHref || "/collections/products"}
                    className="sport-category"
                  >
                    <Image
                      src={card.imageUrl}
                      alt={card.altText || card.title}
                      fill
                      sizes="(max-width: 640px) 88vw, (max-width: 1000px) 48vw, 33vw"
                    />
                    <div className="sport-category-shade" />
                    <div className="sport-category-copy">
                      <span>{card.eyebrow || "COLLECTION"}</span>
                      <h3>{card.title}</h3>
                      <span className="sport-category-cta">
                        {card.ctaLabel || "Shop collection"} <ArrowUpRight size={17} />
                      </span>
                    </div>
                  </Link>
                ))
              : [0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="sport-category animate-pulse"
                    aria-hidden="true"
                  />
                ))}
          </div>
        </section>
      )}
      <ProductShowcase arrivals={arrivals} hotItems={hotItems} />
      {(editorialFeature || !mediaLoaded) && (
        <div className="studio-editorial-frame">
          <section className="sport-editorial" aria-labelledby="editorial-heading">
            <div className="sport-editorial-image">
              {editorialFeature ? (
                <Image
                  src={editorialFeature.imageUrl}
                  alt={editorialFeature.altText || editorialFeature.title}
                  fill
                  sizes="(max-width: 760px) 100vw, 50vw"
                />
              ) : (
                <div className="absolute inset-0 bg-surface animate-pulse" />
              )}
              <span>COLOMBO · FOOTWEAR &amp; APPAREL</span>
            </div>
            <div className="sport-editorial-copy">
              <p className="sport-eyebrow">
                {editorialFeature?.eyebrow || "WEEKDAY TO WEEKEND"}
              </p>
              <h2 id="editorial-heading">
                {editorialFeature?.title || "Designed for your daily rhythm."}
              </h2>
              <p>
                {editorialFeature?.subtitle ||
                  "Clean silhouettes, tactile fabrics, and fair LKR pricing delivered island-wide."}
              </p>
              <Link
                className="sport-button sport-button-ink"
                href={editorialFeature?.ctaHref || "/collections/products"}
              >
                {editorialFeature?.ctaLabel || "Explore Collection"}{" "}
                <ArrowUpRight size={18} className="shrink-0 stroke-current text-current" />
              </Link>
            </div>
          </section>
        </div>
      )}
      <section className="sport-statement">
        <p className="sport-eyebrow">COLOMBO STUDIO · SRI LANKA</p>
        <h2>Quiet craft. Honest value.</h2>
        <p>
          Footwear, sneakers, and everyday garments selected for Sri Lankan streets.
        </p>
        <Link href="/aboutUs" className="sport-text-link">
          Get to know neverbe. <ArrowUpRight size={17} />
        </Link>
      </section>
      <SEOContent />
    </div>
  );
}
