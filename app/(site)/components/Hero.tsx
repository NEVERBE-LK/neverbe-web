import { useState, useEffect, useMemo } from "react";
import Image from "@/src/compat/Image";
import Link from "@/src/compat/Link";
import { ArrowUpRight, ArrowDown, Sparkles } from "lucide-react";
import type { StorefrontMediaItem } from "@/actions/storefrontMediaAction";
import { useSeason } from "@/utils/seasonContext";
import { SEASON_METADATA } from "@/utils/getSeason";

interface HeroSlide {
  id: string;
  type: "editorial" | "banner";
  url: string;
  alt: string;
  link?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  primaryButtonText?: string;
  primaryButtonLink?: string;
  secondaryButtonText?: string;
  secondaryButtonLink?: string;
}

export default function Hero({
  mediaSlides = [],
  loaded = false,
}: {
  mediaSlides?: StorefrontMediaItem[];
  loaded?: boolean;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [firstImageLoaded, setFirstImageLoaded] = useState(false);

  const slideList: HeroSlide[] = useMemo(() => {
    return (mediaSlides || [])
      .filter((m) => Boolean(m.imageUrl))
      .map((m) => {
        if (m.slot === "banner") {
          return {
            id: m.id,
            type: "banner" as const,
            url: m.imageUrl,
            alt: m.altText || m.title || "Campaign Banner",
            link: m.ctaHref || "/collections/offers",
          };
        }
        return {
          id: m.id,
          type: "editorial" as const,
          url: m.imageUrl,
          alt: m.altText || m.title,
          eyebrow: m.eyebrow || "COLOMBO ATELIER · SHOES & APPAREL",
          title: m.title,
          description: m.subtitle || "",
          primaryButtonText: m.ctaLabel || "Shop New Arrivals",
          primaryButtonLink: m.ctaHref || "/collections/new-arrivals",
          secondaryButtonText: m.secondaryCtaLabel || "",
          secondaryButtonLink: m.secondaryCtaHref || "",
        };
      });
  }, [mediaSlides]);

  useEffect(() => {
    if (slideList.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slideList.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slideList.length]);

  const { season } = useSeason();
  const seasonMeta = season ? SEASON_METADATA[season] : null;
  const activeIndex = slideList.length > 0 ? currentIndex % slideList.length : 0;
  const currentSlide = slideList[activeIndex];
  const isEditorialSlide = !currentSlide || currentSlide.type === "editorial";

  return (
    <div className="studio-hero-frame">
      <section
        className={`sport-hero ${currentSlide && !isEditorialSlide ? "is-banner-active" : ""}`}
        aria-labelledby="hero-heading"
      >
        {seasonMeta && (
          <Link
            href={seasonMeta.ctaHref}
            className="sport-hero-season-pill"
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{seasonMeta.badgeLabel}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        )}
        {slideList.map((slide, index) => {
          const isCurrent = index === activeIndex;
          const isNext =
            firstImageLoaded && index === (activeIndex + 1) % slideList.length;
          if (!isCurrent && !isNext && index !== 0) return null;

          const isBanner = slide.type === "banner";

          const imageNode = (
            <Image
              src={slide.url}
              alt={slide.alt}
              fill
              priority={index === 0}
              onLoad={index === 0 ? () => setFirstImageLoaded(true) : undefined}
              sizes="(max-width: 1560px) 100vw, 1520px"
              className={`sport-hero-image ${
                isBanner ? "sport-hero-banner-image" : ""
              } transition-opacity duration-700 ease-out ${
                isCurrent ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            />
          );

          if (isBanner && slide.link) {
            return (
              <Link
                key={slide.id || index}
                href={slide.link}
                aria-label={`View ${slide.alt}`}
                className={`absolute inset-0 z-0 transition-opacity duration-700 ease-out ${
                  isCurrent ? "opacity-100 cursor-pointer" : "opacity-0 pointer-events-none"
                }`}
              >
                {imageNode}
              </Link>
            );
          }

          return <div key={slide.id || index}>{imageNode}</div>;
        })}

        {/* Warm Obsidian scrim when media is active, or clean studio fallback gradient when empty/loading */}
        {isEditorialSlide && (
          <div
            className={`sport-hero-scrim transition-opacity duration-500 ease-out ${
              !currentSlide && loaded ? "is-fallback" : ""
            }`}
            aria-hidden="true"
          />
        )}

        {isEditorialSlide && (
          <div
            key={currentSlide?.id || "hero-fallback"}
            className="sport-hero-content transition-all duration-500 ease-out opacity-100 translate-y-0"
          >
            <p className="sport-eyebrow">
              {currentSlide?.eyebrow ||
                seasonMeta?.heroTag ||
                "COLOMBO ATELIER · SHOES & APPAREL"}
            </p>
            <h1 id="hero-heading">
              {currentSlide?.title || "Curated for Every Day."}
            </h1>
            <p>
              {currentSlide?.description ||
                "Shop sneakers, everyday leather footwear, slides, and heavyweight apparel across Sri Lanka."}
            </p>
            <div className="sport-hero-buttons">
              <Link
                href={currentSlide?.primaryButtonLink || "/collections/new-arrivals"}
                className="sport-button sport-button-accent"
              >
                {currentSlide?.primaryButtonText || "Shop New Arrivals"}{" "}
                <ArrowUpRight size={18} className="shrink-0 stroke-current text-current" />
              </Link>
              {(currentSlide?.secondaryButtonLink &&
                currentSlide?.secondaryButtonText) ||
              !currentSlide ? (
                <Link
                  href={currentSlide?.secondaryButtonLink || "/collections/products"}
                  className="sport-hero-link"
                >
                  {currentSlide?.secondaryButtonText || "Explore All"}{" "}
                  <ArrowUpRight size={16} />
                </Link>
              ) : null}
            </div>
          </div>
        )}

        <div className="sport-hero-bottom">
          {slideList.length > 1 && (
            <div className="sport-hero-dots" aria-label="Slide indicators">
              {slideList.map((slide, i) => (
                <button
                  key={slide.id || i}
                  type="button"
                  onClick={() => setCurrentIndex(i)}
                  className={`sport-hero-dot ${i === activeIndex ? "active" : ""}`}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === activeIndex ? "true" : undefined}
                />
              ))}
            </div>
          )}
          <a href="#discover" aria-label="Discover the collection">
            <ArrowDown size={18} />
          </a>
        </div>
      </section>
    </div>
  );
}
