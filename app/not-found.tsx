import Link from "@/src/compat/Link";
import { ArrowRight } from "lucide-react";
import { useDocumentHead } from "@/src/compat/seo";

const NotFound = () => {
  useDocumentHead({
    title: "Page Not Found | neverbe.",
    description:
      "The requested page could not be found on neverbe. Sri Lanka. Browse running shoes, sneakers, slides and clothing.",
    noindex: true,
    nofollow: true,
  });
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center bg-void text-primary px-4 sm:px-6 py-20 relative overflow-hidden">
      <div className="text-center max-w-lg w-full relative z-10">
        <span className="v2-section-label mb-3">ERROR 404</span>

        <h1 className="font-display text-[92px] sm:text-[132px] md:text-[164px] leading-none font-bold tracking-tight text-primary select-none m-0">
          404
        </h1>

        <div className="mt-4 mb-8 space-y-2">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-primary m-0">
            Page Not Found
          </h2>
          <p className="text-xs sm:text-sm font-medium leading-relaxed text-secondary max-w-md mx-auto m-0">
            The item or page you are looking for might have been moved, renamed, or is temporarily offline.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/" className="commerce-primary">
            Return Home <ArrowRight size={16} />
          </Link>
          <Link href="/collections/products" className="commerce-secondary">
            Explore Collection
          </Link>
        </div>
      </div>

      <p className="mt-14 text-[11px] text-muted font-mono uppercase tracking-widest m-0">
        Need assistance?{" "}
        <Link href="/contact" className="text-accent underline ml-1">
          Contact Support
        </Link>
      </p>
    </div>
  );
};

export default NotFound;
