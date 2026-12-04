import { Order } from "@/interfaces/Order";
import { getGuestId } from "@/utils/guestSession";
import axiosInstance from "./axiosInstance";

export interface TrackingEvent {
  date: string;
  status: string;
}

export interface OrderTrackingResponse {
  trackingNumber: string | null;
  courier?: string;
  history: TrackingEvent[];
  error?: string;
}

const guestHeaders = () => {
  const id = getGuestId();
  return id ? { "X-Guest-Id": id } : undefined;
};

/**
 * Generate official Order ID from server (with active ERP prefix e.g. ORD-)
 */
export const generateServerOrderId = async (): Promise<string> => {
  try {
    const response = await axiosInstance.get("/web/orders/generate-id", {
      headers: guestHeaders(),
    });
    if (response.data && response.data.orderId) {
      return response.data.orderId;
    }
  } catch (e) {
    console.warn("Server order ID endpoint offline, generating server-pattern ID with ORD- prefix", e);
  }
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const randPart = Math.floor(100000 + Math.random() * 900000);
  return `${datePart}${randPart}`;
};

/**
 * Add new order
 */
export const addNewOrder = async (newOrder: Order) => {
  const formData = new FormData();
  formData.append("data", JSON.stringify(newOrder));
  const response = await axiosInstance.post("/web/orders", formData, {
    headers: guestHeaders(),
  });

  return response.data;
};

/**
 * Initiate KOKO Payment
 */
export const initiateKOKOPayment = async (payload: any) => {
  const formData = new FormData();
  formData.append("data", JSON.stringify(payload));
  const response = await axiosInstance.post(
    "/web/ipg/koko/initiate",
    formData,
    {
      headers: guestHeaders(),
    },
  );

  return response.data;
};

/**
 * Initiate PayHere Payment
 */
export const initiatePayHerePayment = async (payload: any) => {
  const formData = new FormData();
  formData.append("data", JSON.stringify(payload));
  const response = await axiosInstance.post(
    "/web/ipg/payhere/initiate",
    formData,
    {
      headers: guestHeaders(),
    },
  );

  return response.data;
};

/**
 * Submit form to external payment gateway
 */
export const submitExternalForm = (
  action: string,
  payload: Record<string, string>,
) => {
  if (typeof window === "undefined") return;
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  form.style.display = "none";

  Object.entries(payload).forEach(([key, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = value;
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
};

/**
 * Request OTP for COD verification
 */
export const requestOTP = async (phoneNumber: string) => {
  const formData = new FormData();
  formData.append("data", JSON.stringify({ phoneNumber }));
  const response = await axiosInstance.post("/web/otp", formData, {
    headers: guestHeaders(),
  });

  return response.data;
};

/**
 * Verify OTP for COD
 */
export const verifyOTP = async (phoneNumber: string, otp: string) => {
  const formData = new FormData();
  formData.append("data", JSON.stringify({ phoneNumber, otp }));
  const response = await axiosInstance.post("/web/otp/verify", formData, {
    headers: guestHeaders(),
  });

  return response.data;
};

/**
 * Send Notifications for COD
 */
export const sendCODOrderNotifications = async (orderId: string) => {
  const response = await axiosInstance.get(
    `/web/orders/${encodeURIComponent(orderId.trim())}/cod/notifications`,
    {
      headers: guestHeaders(),
    },
  );

  return response.data;
};

export const getOrderById = async (orderId: string) => {
  const res = await axiosInstance.get(
    `/web/orders/${encodeURIComponent(orderId.trim())}`,
  );
  const data = res.data;
  return data.data || data;
};

export const getOrderTracking = async (
  orderId: string,
): Promise<OrderTrackingResponse> => {
  const res = await axiosInstance.get(
    `/web/orders/${encodeURIComponent(orderId.trim())}/tracking`,
  );
  const payload = res.data?.data ?? res.data;
  return {
    trackingNumber: payload?.trackingNumber ?? null,
    courier: payload?.courier,
    history: Array.isArray(payload?.history) ? payload.history : [],
    error: payload?.error,
  };
};

/**
 * Process a delivery fee prepayment for high-risk COD orders
 */
export const processDeliveryFeePrepayment = async (
  order: Order,
  customer: any,
) => {
  const payload = {
    orderId: `${order.orderId}-FEE`,
    amount: Number(order.shippingFee || 0).toFixed(2),
    firstName: customer.firstName || customer.first_name || "",
    lastName: customer.lastName || customer.last_name || "",
    email: customer.email || "",
    phone: customer.phone || "",
    address: customer.address || "",
    city: customer.city || "",
    items: `Delivery Prepayment Fee for Order #${order.orderId}`,
  };

  const formData = new FormData();
  formData.append("data", JSON.stringify(payload));

  const response = await axiosInstance.post(
    "/web/ipg/payhere/initiate-shipping-prepaid",
    formData,
    {
      headers: guestHeaders(),
    },
  );

  return response.data;
};
