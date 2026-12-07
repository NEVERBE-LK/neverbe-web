import Link from "@/src/compat/Link";
import { IoHelpCircleOutline, IoRefresh } from "react-icons/io5";
import FailAnimationComponent from "@/app/(site)/checkout/fail/components/FailAnimationComponent";
import { useSearchParams } from "@/src/compat/navigation";
import { useDocumentHead } from "@/src/compat/seo";

export default function CheckoutFailPage() {
  const searchParams = useSearchParams();
  const errorMsg = searchParams.get("error") || "Transaction declined";

  useDocumentHead({ title: "Transaction Failed | neverbe.", noindex: true });

  return (
    <div className="w-full min-h-[75vh] bg-void text-primary py-16 px-4 md:px-8 flex flex-col items-center justify-center text-center">
      <div className="w-full max-w-xl animate-fadeIn v2-glass p-8 sm:p-10 rounded-2xl border border-glass-border">
        <FailAnimationComponent />

        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-none mb-3 text-error m-0">
          Order Failed
        </h1>

        <p className="text-xs sm:text-sm text-secondary font-medium mb-6 leading-relaxed m-0">
          We couldn&apos;t process your transaction. This might be due to a network issue or a payment gateway decline.
        </p>

        <div className="inline-block px-3.5 py-1.5 bg-error/10 border border-error/30 rounded-lg mb-8">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-error m-0">
            Error: {errorMsg}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center w-full">
          <Link href="/checkout" className="commerce-primary flex-1">
            <IoRefresh size={16} />
            <span>Try Again</span>
          </Link>

          <Link href="/contact" className="commerce-secondary flex-1">
            <IoHelpCircleOutline size={18} />
            <span>Contact Support</span>
          </Link>
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="text-[11px] font-mono uppercase tracking-widest text-muted hover:text-accent transition-colors"
          >
            Return to Home Page
          </Link>
        </div>
      </div>
    </div>
  );
}
