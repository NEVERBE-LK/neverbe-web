import Link from "@/src/compat/Link";

export default function SEOContent() {
  return (
    <section
      className="sport-local sport-section"
      aria-labelledby="local-heading"
    >
      <div>
        <p className="sport-eyebrow">YOUR LOCAL DESTINATION</p>
        <h2 id="local-heading">
          Shoes, clothing &amp; accessories.
          <br />
          Delivered across Sri Lanka.
        </h2>
      </div>
      <div>
        <p>
          Discover running and jogging shoes, gym and sports trainers, everyday
          sneakers, casual shoes, slides and wardrobe essentials at neverbe.
          Shop online from Colombo, Gampaha, Kandy, Galle, Jaffna and across
          Sri Lanka, with transparent prices in Sri Lankan rupees (LKR), Cash
          on Delivery, PayHere card payments and KOKO 3-month instalments.
        </p>
        <p>
          Explore newly landed pairs, check each product&apos;s UK/EU size guide
          and finish notes, and review our 7-day size exchange policy before
          you order. Need fit help? Visit our Delgoda showroom or contact our
          team directly.
        </p>
        <div className="sport-local-links">
          <Link href="/collections/running-shoes">Running shoes</Link>
          <Link href="/collections/sports-shoes">Sports &amp; gym shoes</Link>
          <Link href="/collections/sneakers">Sneakers</Link>
          <Link href="/collections/slides-sandals">Slides &amp; sandals</Link>
          <Link href="/collections/casual-shoes">Casual shoes</Link>
          <Link href="/collections/boots">Boots</Link>
          <Link href="/collections/mens-clothing">Clothing</Link>
          <Link href="/collections/new-arrivals">New arrivals</Link>
          <Link href="/collections/offers">Shoe deals &amp; offers</Link>
          <Link href="/collections/products">All shoes &amp; clothing</Link>
          <Link href="/policies/shipping-return-policy">
            Delivery &amp; returns
          </Link>
          <Link href="/contact">Contact us</Link>
        </div>
      </div>
    </section>
  );
}
