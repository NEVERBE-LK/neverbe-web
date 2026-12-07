import Link from "@/src/compat/Link";
import { ArrowUpRight } from "lucide-react";

export default function ProductsHeader() {
  return (
    <section className="sport-section sport-catalog-heading">
      <div className="sport-section-heading">
        <div>
          <p className="sport-eyebrow">THE COMPLETE COLLECTION</p>
          <h1>Shoes, clothing & everyday essentials.</h1>
          <p>
            Footwear and apparel for every day. Browse the neverbe. collection.
          </p>
        </div>
        <Link href="/collections/combos" className="sport-text-link">
          Explore combos <ArrowUpRight size={18} />
        </Link>
      </div>
    </section>
  );
}
