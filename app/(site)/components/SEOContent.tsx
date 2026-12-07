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
          Discover sneakers, casual shoes, formal pairs, slides and everyday
          clothing at neverbe.. Shop online from Colombo, Kandy, Galle, Jaffna
          and across the island, with prices in Sri Lankan rupees and cash on
          delivery available.
        </p>
        <p>
          Explore the latest arrivals, find your fit, and check our delivery and
          return policy before you order. Need a hand? Our team in Delgoda is
          here to help.
        </p>
        <div className="sport-local-links">
          <Link href="/collections/new-arrivals">New arrivals</Link>
          <Link href="/collections/sneakers">Sneakers</Link>
          <Link href="/collections/mens-clothing">Clothing</Link>
          <Link href="/collections/slides-sandals">Slides &amp; sandals</Link>
          <Link href="/collections/products">All shoes &amp; clothing</Link>
          <Link href="/policies/shipping-return-policy">
            Delivery & returns
          </Link>
          <Link href="/contact">Contact us</Link>
        </div>
      </div>
    </section>
  );
}
