import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import SuccessPageClient from "./components/SuccessPageClient";
import { getOrderById } from "@/actions/orderAction";
import { useParams } from "@/src/compat/navigation";
import { useDocumentHead } from "@/src/compat/seo";
import ComponentLoader from "@/components/ComponentLoader";
import type { Order } from "@/interfaces/Order";

export default function CheckoutSuccessPage() {
  const { orderId = "" } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useDocumentHead({ title: "Order Success | NEVERBE", noindex: true });

  useEffect(() => {
    if (!orderId) {
      setFailed(true);
      setLoading(false);
      return;
    }

    let active = true;
    getOrderById(orderId)
      .then((res) => {
        if (!active) return;
        if (
          !res ||
          res.status?.toUpperCase() === "CANCELLED" ||
          res.status?.toUpperCase() === "CANCELED"
        ) {
          setFailed(true);
        } else {
          setOrder(res);
        }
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-void">
        <ComponentLoader />
      </div>
    );
  }

  if (failed || !order) {
    return <Navigate to="/checkout/fail" replace />;
  }

  return <SuccessPageClient order={order} />;
}
