import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { scrollToTopInstant } from "@/src/compat/navigation";
import ComponentLoader from "@/components/ComponentLoader";
import SiteLayout from "@/app/(site)/layout";
import HomePage from "@/app/(site)/page";
import CartPage from "@/app/(site)/cart/page";
import SearchPage from "@/app/(site)/search/page";
import CheckoutLayout from "@/app/(site)/checkout/layout";
import ProductsLayout from "@/app/(site)/collections/products/layout";
import ProductsPage from "@/app/(site)/collections/products/page";
import ProductDetailPage from "@/app/(site)/collections/products/[itemId]/page";
import CategoryPage from "@/app/(site)/collections/[category]/page";
import CombosPage from "@/app/(site)/collections/combos/page";
import ComboDetailPage from "@/app/(site)/collections/combos/[comboId]/page";
import NewArrivalsPage from "@/app/(site)/collections/new-arrivals/page";
import OffersPage from "@/app/(site)/collections/offers/page";
import NotFoundPage from "@/app/not-found";

const AboutUsPage = lazy(() => import("@/app/(site)/aboutUs/page"));
const ContactPage = lazy(() => import("@/app/(site)/contact/page"));
const WishlistPage = lazy(() => import("@/app/(site)/wishlist/page"));
const CheckoutPage = lazy(() => import("@/app/(site)/checkout/page"));
const CheckoutFailPage = lazy(() => import("@/app/(site)/checkout/fail/page"));
const CheckoutSuccessPage = lazy(
  () => import("@/app/(site)/checkout/success/[orderId]/page")
);
const PrivacyPolicyPage = lazy(() => import("@/app/(site)/policies/privacy-policy/page"));
const ShippingReturnPolicyPage = lazy(
  () => import("@/app/(site)/policies/shipping-return-policy/page")
);
const TermsConditionsPage = lazy(
  () => import("@/app/(site)/policies/terms-conditions/page")
);
const EBillPage = lazy(() => import("@/app/ebill/[orderId]/page"));
const MaintenancePage = lazy(() => import("@/app/maintenance/page"));

const GOOGLE_REVIEW_URL =
  "https://search.google.com/local/writereview?placeid=ChIJ2TyZoff_4joRgDt7is46uRk";

function GoogleReviewRedirect() {
  useEffect(() => {
    window.location.replace(GOOGLE_REVIEW_URL);
  }, []);
  return null;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useLayoutEffect(() => {
    if (hash) return;
    scrollToTopInstant();
    const rafId = window.requestAnimationFrame(scrollToTopInstant);
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/aboutUs" element={<AboutUsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route
            path="/account/wishlist"
            element={<Navigate to="/wishlist" replace />}
          />

          <Route
            path="/checkout"
            element={
              <CheckoutLayout>
                <CheckoutPage />
              </CheckoutLayout>
            }
          />
          <Route path="/checkout/fail" element={<CheckoutFailPage />} />
          <Route path="/checkout/success/:orderId" element={<CheckoutSuccessPage />} />

          <Route
            path="/collections/products"
            element={
              <ProductsLayout>
                <ProductsPage />
              </ProductsLayout>
            }
          />
          <Route
            path="/collections/products/:itemId"
            element={
              <ProductsLayout>
                <ProductDetailPage />
              </ProductsLayout>
            }
          />
          <Route path="/collections/combos" element={<CombosPage />} />
          <Route path="/collections/combos/:comboId" element={<ComboDetailPage />} />
          <Route path="/collections/new-arrivals" element={<NewArrivalsPage />} />
          <Route path="/collections/offers" element={<OffersPage />} />
          <Route path="/collections/:category" element={<CategoryPage />} />

          <Route path="/policies/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route
            path="/policies/shipping-return-policy"
            element={<ShippingReturnPolicyPage />}
          />
          <Route path="/policies/terms-conditions" element={<TermsConditionsPage />} />
        </Route>

        <Route path="/account" element={<Navigate to="/" replace />} />
        <Route
          path="/account/login"
          element={<Navigate to="/" replace />}
        />
        <Route
          path="/account/register"
          element={<Navigate to="/" replace />}
        />
        <Route path="/review" element={<GoogleReviewRedirect />} />
        <Route path="/review/*" element={<GoogleReviewRedirect />} />
        <Route
          path="/ebill/:orderId"
          element={
            <Suspense fallback={<ComponentLoader fullScreen />}>
              <EBillPage />
            </Suspense>
          }
        />
        <Route
          path="/maintenance"
          element={
            <Suspense fallback={<ComponentLoader fullScreen />}>
              <MaintenancePage />
            </Suspense>
          }
        />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
    </>
  );
}
