import CheckoutForm from "./components/CheckoutForm";
import { useDocumentHead } from "@/src/compat/seo";

export default function CheckoutPage() {
  useDocumentHead({ title: "Secure Checkout | neverbe.", noindex: true });
  return (
    <div className="commerce-checkout w-full max-w-[1240px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 lg:py-10">
      <CheckoutForm />
    </div>
  );
}
