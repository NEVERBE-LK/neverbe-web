import React, { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "@/src/compat/Link";
import { useRouter, useSearchParams } from "@/src/compat/navigation";
import { useDocumentHead } from "@/src/compat/seo";
import {
  getOrderById,
  getOrderTracking,
  processDeliveryFeePrepayment,
  submitExternalForm,
  type OrderTrackingResponse,
} from "@/actions/orderAction";
import { toSafeLocaleString } from "@/actions/utilAction";
import ComponentLoader from "@/components/ComponentLoader";
import Spinner from "@/components/Spinner";
import type { Order } from "@/interfaces/Order";
import { addRecentOrderId, getRecentOrderIds } from "@/utils/guestSession";
import {
  ArrowRight,
  FileText,
  Package,
  Search,
  Truck,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";

export default function TrackOrderPage() {
  useDocumentHead({
    title: "Track Your Order - Neverbe",
    description:
      "Check live order status and courier tracking updates for your Neverbe order.",
    noindex: true,
  });

  const router = useRouter();
  const searchParams = useSearchParams();
  const initialOrderId = (searchParams.get("orderId") || "").trim();

  const [inputOrderId, setInputOrderId] = useState(initialOrderId);
  const [recentOrderIds, setRecentOrderIds] = useState<string[]>([]);
  const [order, setOrder] = useState<Order | null>(null);
  const [tracking, setTracking] = useState<OrderTrackingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [payingFee, setPayingFee] = useState(false);

  const lookupOrder = useCallback(async (rawId: string) => {
    const cleanId = rawId.trim().replace(/^#/, "");
    if (!cleanId) return;

    setLoading(true);
    setErrorMessage(null);
    setOrder(null);
    setTracking(null);

    try {
      const [orderData, trackingData] = await Promise.all([
        getOrderById(cleanId),
        getOrderTracking(cleanId).catch(() => null),
      ]);

      if (!orderData || !orderData.orderId) {
        setErrorMessage(
          `We couldn't find an order matching #${cleanId}. Please check your Order ID and try again.`,
        );
        return;
      }

      setOrder(orderData);
      setTracking(trackingData);
      addRecentOrderId(orderData.orderId);
      setRecentOrderIds(getRecentOrderIds());
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 404) {
        setErrorMessage(
          `Order #${cleanId} was not found. Please double-check your confirmation receipt.`,
        );
      } else {
        setErrorMessage(
          "We couldn't retrieve your order details right now. Please try again shortly.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRecentOrderIds(getRecentOrderIds());
  }, []);

  useEffect(() => {
    if (initialOrderId) {
      setInputOrderId(initialOrderId);
      void lookupOrder(initialOrderId);
    }
  }, [initialOrderId, lookupOrder]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanId = inputOrderId.trim().replace(/^#/, "");
    if (!cleanId) {
      toast.error("Please enter your Order ID");
      return;
    }
    router.replace(`/track-order?orderId=${encodeURIComponent(cleanId)}`);
    void lookupOrder(cleanId);
  };

  const handleSelectRecent = (id: string) => {
    setInputOrderId(id);
    router.replace(`/track-order?orderId=${encodeURIComponent(id)}`);
    void lookupOrder(id);
  };

  const handlePayFeeNow = async () => {
    if (!order) return;
    setPayingFee(true);
    try {
      const payhereResponse = await processDeliveryFeePrepayment(
        order,
        order.customer,
      );
      submitExternalForm(payhereResponse.actionUrl, payhereResponse.payload);
    } catch {
      toast.error("Failed to launch delivery fee prepayment. Please try again.");
    } finally {
      setPayingFee(false);
    }
  };

  const isCOD =
    (order?.paymentMethod || "").toLowerCase().includes("cod") ||
    (order?.paymentMethod || "").toLowerCase().includes("cash on delivery");
  const isHighRiskPending =
    Boolean(order) &&
    isCOD &&
    order?.riskStatus === "HIGH_RISK" &&
    !order?.deliveryFeePrepaid;

  const itemsSubtotal = (order?.items || []).reduce(
    (sum, item) => sum + (item.price - (item.discount || 0)) * item.quantity,
    0,
  );
  const couponDiscount = order?.couponDiscount || order?.discount || 0;
  const promotionDiscount = order?.promotionDiscount || 0;
  const computedTotal =
    typeof order?.total === "number"
      ? order.total
      : Math.max(0, itemsSubtotal - couponDiscount - promotionDiscount) +
        (order?.shippingFee || 0) +
        (order?.fee || 0);

  return (
    <main
      id="main-content"
      className="commerce-legacy w-full min-h-screen bg-surface text-primary pt-28 pb-20"
    >
      <div className="max-w-4xl mx-auto px-4 md:px-8">
        <div className="mb-10">
          <span className="v2-section-label mb-2">ORDER STATUS &amp; DELIVERY</span>
          <h1 className="v2-section-title text-[clamp(2.25rem,5vw,3.75rem)] font-black uppercase tracking-tight text-primary mb-2">
            Track Your Order
          </h1>
          <p className="text-sm md:text-base font-medium text-secondary m-0 max-w-xl">
            Enter your Order ID from your confirmation receipt or SMS to check
            live order status and courier updates.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="v2-glass p-4 sm:p-6 rounded-3xl border border-glass-border mb-6"
        >
          <label
            htmlFor="track-order-id"
            className="block text-[11px] font-black uppercase tracking-widest text-secondary mb-2"
          >
            Order ID
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="track-order-id"
                type="text"
                value={inputOrderId}
                onChange={(e) => setInputOrderId(e.target.value)}
                placeholder="e.g. ORD-261204123456"
                className="w-full h-12 pl-11 pr-4 rounded-2xl bg-void border border-glass-border text-primary font-bold text-sm focus:outline-none focus:border-accent"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="commerce-primary h-12 px-7 shrink-0"
            >
              {loading ? <Spinner /> : "Track Order"}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        {recentOrderIds.length > 0 && (
          <div className="mb-8">
            <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">
              Recent Orders on This Device
            </p>
            <div className="flex flex-wrap gap-2">
              {recentOrderIds.map((id) => {
                const isActive = order?.orderId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectRecent(id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                      isActive
                        ? "bg-accent text-accent-text border-accent"
                        : "bg-glass text-primary border-glass-border hover:border-accent"
                    }`}
                  >
                    #{id}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {loading && (
          <div className="py-12 flex justify-center">
            <ComponentLoader />
          </div>
        )}

        {!loading && errorMessage && (
          <div
            role="alert"
            className="v2-glass p-6 rounded-3xl border border-error/40 text-center space-y-2"
          >
            <p className="text-sm font-bold text-error m-0">{errorMessage}</p>
            <p className="text-xs text-secondary m-0">
              Need help?{" "}
              <Link href="/contact" className="text-accent underline">
                Contact our support team
              </Link>
              .
            </p>
          </div>
        )}

        {!loading && order && (
          <div className="space-y-6">
            <div className="v2-glass p-6 sm:p-8 rounded-3xl border border-glass-border space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-glass-border pb-5">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">
                    Order Summary
                  </span>
                  <h2 className="text-2xl font-black uppercase tracking-tight text-primary m-0">
                    #{order.orderId}
                  </h2>
                  <p className="text-xs text-secondary mt-1 m-0">
                    Placed {toSafeLocaleString(order.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="px-3.5 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-black uppercase tracking-wider">
                    {order.status || "Processing"}
                  </span>
                  <span className="px-3.5 py-1.5 rounded-full bg-void border border-glass-border text-primary text-xs font-bold uppercase tracking-wider">
                    {order.paymentMethod || "Payment"} ·{" "}
                    {order.paymentStatus || "Pending"}
                  </span>
                </div>
              </div>

              {isHighRiskPending && (
                <div className="p-4 rounded-2xl bg-warning/10 border border-warning/30 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      size={18}
                      className="text-warning shrink-0 mt-0.5"
                    />
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-warning m-0">
                        Delivery Fee Prepayment Pending (LKR {order.shippingFee})
                      </p>
                      <p className="text-xs text-secondary mt-1 m-0 leading-relaxed">
                        Complete the LKR {order.shippingFee} online delivery fee
                        payment so our dispatch team can send out your package.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={payingFee}
                    onClick={handlePayFeeNow}
                    className="commerce-primary h-10 px-5 text-xs"
                  >
                    {payingFee
                      ? "Launching..."
                      : `Pay LKR ${order.shippingFee} Delivery Fee Online`}
                  </button>
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Truck size={18} className="text-accent" />
                  <h3 className="text-sm font-black uppercase tracking-wider text-primary m-0">
                    Courier &amp; Live Tracking
                  </h3>
                </div>

                {tracking?.trackingNumber || order.trackingNumber ? (
                  <div className="p-4 rounded-2xl bg-void border border-glass-border space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-secondary">
                        Courier:{" "}
                        <strong className="text-primary">
                          {tracking?.courier || order.courier || "Domex"}
                        </strong>
                      </span>
                      <span className="text-secondary">
                        Tracking No:{" "}
                        <strong className="text-primary font-mono">
                          {tracking?.trackingNumber || order.trackingNumber}
                        </strong>
                      </span>
                    </div>

                    {tracking?.history && tracking.history.length > 0 ? (
                      <ol className="space-y-3 m-0 p-0 list-none border-l-2 border-accent/40 pl-4">
                        {tracking.history.map((event, idx) => (
                          <li key={`${event.date}-${idx}`} className="text-xs">
                            <span className="block font-bold text-primary">
                              {event.status}
                            </span>
                            <span className="text-muted text-[11px]">
                              {event.date}
                            </span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-xs text-secondary m-0">
                        Tracking number assigned. Live courier scans will appear
                        here shortly.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-void border border-glass-border flex items-center gap-3 text-xs text-secondary">
                    <Package size={18} className="text-muted shrink-0" />
                    <span>
                      Your order is being prepared for dispatch. Courier
                      tracking details will appear here once shipped.
                    </span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-primary mb-3">
                  Items ({order.items?.length || 0})
                </h3>
                <div className="divide-y divide-glass-border rounded-2xl bg-void border border-glass-border px-4">
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={`${item.itemId}-${item.size || idx}`}
                      className="py-3 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <p className="font-bold text-primary m-0">{item.name}</p>
                        <p className="text-muted m-0 mt-0.5">
                          {[item.variantName, item.size]
                            .filter(Boolean)
                            .join(" · ")}{" "}
                          · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-bold text-primary shrink-0">
                        LKR{" "}
                        {(
                          (item.price - (item.discount || 0)) *
                          item.quantity
                        ).toLocaleString("en-LK")}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-secondary">
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="font-bold text-primary">
                      {order.shippingFee
                        ? `LKR ${order.shippingFee.toLocaleString("en-LK")}`
                        : "FREE"}
                    </span>
                  </div>
                  {(couponDiscount > 0 || promotionDiscount > 0) && (
                    <div className="flex justify-between text-accent font-bold">
                      <span>Discounts</span>
                      <span>
                        - LKR{" "}
                        {(couponDiscount + promotionDiscount).toLocaleString(
                          "en-LK",
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-glass-border text-sm font-black text-primary">
                    <span>Total</span>
                    <span>LKR {computedTotal.toLocaleString("en-LK")}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  href={`/ebill/${encodeURIComponent(order.orderId || "")}`}
                  className="commerce-secondary flex-1"
                >
                  <FileText size={16} />
                  View / Download eBill
                </Link>
                <Link href="/collections/products" className="commerce-primary flex-1">
                  Continue Shopping
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
