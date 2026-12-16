import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import SuccessPageClient from "./components/SuccessPageClient";
import { getOrderById, verifyKOKOPayment } from "@/actions/orderAction";
import { useParams } from "@/src/compat/navigation";
import { useDocumentHead } from "@/src/compat/seo";
import ComponentLoader from "@/components/ComponentLoader";
import type { Order } from "@/interfaces/Order";

export default function CheckoutSuccessPage() {
  const { orderId = "" } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useDocumentHead({ title: "Order Success | neverbe.", noindex: true });

  useEffect(() => {
    if (!orderId) {
      setFailed(true);
      setLoading(false);
      return;
    }

    let active = true;
    getOrderById(orderId)
      .then(async (res) => {
        if (!active) return;
        if (
          !res ||
          res.status?.toUpperCase() === "CANCELLED" ||
          res.status?.toUpperCase() === "CANCELED"
        ) {
          setFailed(true);
          setLoading(false);
          return;
        }

        const isKoko = (res.paymentMethod || "").toLowerCase().includes("koko");
        const isPaid = (res.paymentStatus || "").toLowerCase() === "paid";
        let resolvedOrder = res;

        if (isKoko && !isPaid) {
          try {
            const verifyRes = await verifyKOKOPayment(orderId);
            if (!active) return;
            if (verifyRes?.paid) {
              const refreshed = await getOrderById(orderId);
              if (!active) return;
              if (refreshed) resolvedOrder = refreshed;
            } else if ((verifyRes?.paymentStatus || "").toLowerCase() === "failed") {
              setFailed(true);
              setLoading(false);
              return;
            }
          } catch (verifyErr) {
            console.warn("Koko verify fallback error:", verifyErr);
          }
        }

        setOrder(resolvedOrder);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching order:", error);
        if (!active) return;
        setFailed(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  if (loading) {
    return <ComponentLoader fullScreen />;
  }

  if (failed || !order) {
    return <Navigate to="/checkout/fail" replace />;
  }

  return <SuccessPageClient order={order} />;
}
