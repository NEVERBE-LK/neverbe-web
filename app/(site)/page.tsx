import { useEffect, useState } from "react";
import Image from "@/src/compat/Image";
import Link from "@/src/compat/Link";
import { ArrowUpRight, Truck, CreditCard, MapPin } from "lucide-react";
import Hero from "./components/Hero";
import ProductShowcase from "./components/ProductShowcase";
import SEOContent from "./components/SEOContent";
import ShopByCategory from "@/components/ShopByCategory";
import { getRecentItems, getHotProducts } from "@/actions/productAction";
import { getSliders } from "@/actions/slideAction";
import { useDocumentHead } from "@/src/compat/seo";
import type { Product } from "@/interfaces/Product";
import type { Slide } from "@/interfaces/Slide";

const categories = [
  {
    name: "The everyday rotation.",
    label: "SNEAKERS & FOOTWEAR",
    href: "/collections/sneakers",
    image:
      "https://images.unsplash.com/photo-1512374382149-233c42b6a83b?auto=format&fit=crop&w=900&q=80",
    alt: "White leather high-top sneakers on dark stone",
    className: "sport-category-shoes",
  },
  {
    name: "Wardrobe staples.",
    label: "CLOTHING & APPAREL",
    href: "/collections/mens-clothing",
    image:
      "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80",
    alt: "T-shirts and everyday clothing on hangers",
    className: "sport-category-active",
  },
  {
    name: "Off-duty. On point.",
    label: "CASUAL SHOES",
    href: "/collections/casual-shoes",
    image:
      "https://images.unsplash.com/photo-1616406432452-07bc5938759d?auto=format&fit=crop&w=900&q=80",
    alt: "Classic brown leather loafers arranged on dark suede",
    className: "sport-category-style",
  },
];

export default function Home() {
  useDocumentHead({
    title: "neverbe. | Shoes & Clothing Online Sri Lanka",
    description:
      "Shop shoes and clothing online in Sri Lanka at neverbe.. Browse sneakers, casual and formal shoes, slides, t-shirts, hoodies and everyday essentials with island-wide cash on delivery.",
    canonical: "https://neverbe.lk",
  });

  const [arrivals, setArrivals] = useState<Product[]>([]);
  const [hotItems, setHotItems] = useState<Product[]>([]);
  const [sliders, setSliders] = useState<Slide[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getRecentItems(8).catch(() => []),
      getHotProducts().catch(() => []),
      getSliders().catch(() => []),
    ]).then(([a, h, s]) => {
      if (!active) return;
      setArrivals(a);
      setHotItems(h);
      setSliders(s);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="sport-home">
      <Hero slides={sliders} />
      <div className="sport-benefits">
        <span>
          <Truck size={19} /> Delivered across Sri Lanka
        </span>
        <span>
          <CreditCard size={19} /> Cash on delivery available
        </span>
        <span>
          <MapPin size={19} /> From our island. For your journey.
        </span>
      </div>
      <ShopByCategory />
      <section
        id="discover"
        className="sport-section"
        aria-labelledby="discover-heading"
      >
        <div className="sport-section-heading">
          <div>
            <p className="sport-eyebrow">SHOES &amp; CLOTHING</p>
            <h2 id="discover-heading">Styled for your day.</h2>
          </div>
          <span className="sport-section-note">
            Footwear &amp; clothing for every occasion.
          </span>
        </div>
        <div className="sport-categories">
          {categories.map((category) => (
            <Link
              key={category.label}
              href={category.href}
              className={`sport-category ${category.className}`}
            >
              <Image
                src={category.image}
                alt={category.alt}
                fill
                sizes="(max-width: 640px) 88vw, (max-width: 1000px) 48vw, 33vw"
              />
              <div className="sport-category-shade" />
              <div className="sport-category-copy">
                <span>{category.label}</span>
                <h3>{category.name}</h3>
                <span className="sport-category-cta">
                  Shop collection <ArrowUpRight size={18} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <ProductShowcase arrivals={arrivals} hotItems={hotItems} />
      <section className="sport-editorial" aria-labelledby="editorial-heading">
        <div className="sport-editorial-image">
          <Image
            src="https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=1200&q=80"
            alt="Model styled in a dark jacket, chinos and white casual sneakers"
            fill
            sizes="(max-width: 760px) 100vw, 50vw"
          />
          <span>FOOTWEAR &amp; APPAREL.</span>
        </div>
        <div className="sport-editorial-copy">
          <p className="sport-eyebrow">WEEKDAY TO WEEKEND</p>
          <h2 id="editorial-heading">
            IT’S MORE
            <br />
            THAN AN
            <br />
            <em>OUTFIT.</em>
            <br />
            IT’S YOU.
          </h2>
          <p>
            From workdays and city errands to late-night plans. Clean shoes,
            versatile clothing, and everyday essentials across Sri Lanka.
          </p>
          <Link
            className="sport-button sport-button-ink text-accent-text"
            href="/collections/products"
          >
            Shop collection{" "}
            <ArrowUpRight size={19} className="shrink-0 stroke-current text-current" />
          </Link>
        </div>
      </section>
      <section className="sport-statement">
        <p className="sport-eyebrow">NEVER ORDINARY. ALWAYS YOU.</p>
        <h2>
          BIG ENERGY.
          <br />
          ISLAND ROOTS.
        </h2>
        <p>
          Shoes, clothing, and everyday wardrobe essentials.
          <br />A fresh perspective from Sri Lanka.
        </p>
        <Link href="/aboutUs" className="sport-text-link">
          Get to know neverbe. <ArrowUpRight size={18} />
        </Link>
      </section>
      <SEOContent />
    </div>
  );
}
