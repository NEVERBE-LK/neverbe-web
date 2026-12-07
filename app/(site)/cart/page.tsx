import CartContents from "@/components/CartContents";
import Link from "@/src/compat/Link";
import { useDocumentHead } from "@/src/compat/seo";

export default function CartPage() {
  useDocumentHead({ title: "Your bag | neverbe.", noindex: true });
  return (
    <div className="commerce-cart-page">
      <div className="commerce-page-heading">
        <p className="sport-eyebrow">YOUR NEXT ROTATION</p>
        <h1>Good things in your bag.</h1>
        <Link href="/collections/products" className="sport-text-link">
          Keep exploring
        </Link>
      </div>
      <CartContents />
    </div>
  );
}
