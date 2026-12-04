import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import SiteLayout from "@/app/(site)/layout";
import HomePage from "@/app/(site)/page";
import AboutUsPage from "@/app/(site)/aboutUs/page";
import ContactPage from "@/app/(site)/contact/page";
import CartPage from "@/app/(site)/cart/page";
import SearchPage from "@/app/(site)/search/page";
import WishlistPage from "@/app/(site)/account/wishlist/page";
import CheckoutLayout from "@/app/(site)/checkout/layout";
import CheckoutPage from "@/app/(site)/checkout/page";
import CheckoutFailPage from "@/app/(site)/checkout/fail/page";
import CheckoutSuccessPage from "@/app/(site)/checkout/success/[orderId]/page";
import ProductsLayout from "@/app/(site)/collections/products/layout";
import ProductsPage from "@/app/(site)/collections/products/page";
import ProductDetailPage from "@/app/(site)/collections/products/[itemId]/page";
import CategoryPage from "@/app/(site)/collections/[category]/page";
import CombosPage from "@/app/(site)/collections/combos/page";
import ComboDetailPage from "@/app/(site)/collections/combos/[comboId]/page";
import NewArrivalsPage from "@/app/(site)/collections/new-arrivals/page";
import OffersPage from "@/app/(site)/collections/offers/page";
import PrivacyPolicyPage from "@/app/(site)/policies/privacy-policy/page";
import ShippingReturnPolicyPage from "@/app/(site)/policies/shipping-return-policy/page";
import TermsConditionsPage from "@/app/(site)/policies/terms-conditions/page";
import AccountPage from "@/app/account/page";
import LoginPage from "@/app/account/login/page";
import RegisterPage from "@/app/account/register/page";
import EBillPage from "@/app/ebill/[orderId]/page";
import MaintenancePage from "@/app/maintenance/page";
import NotFoundPage from "@/app/not-found";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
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
          <Route path="/account/wishlist" element={<WishlistPage />} />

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

        <Route path="/account" element={<AccountPage />} />
        <Route path="/account/login" element={<LoginPage />} />
        <Route path="/account/register" element={<RegisterPage />} />
        <Route path="/ebill/:orderId" element={<EBillPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
