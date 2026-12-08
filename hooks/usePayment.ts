import { useState, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "@/src/compat/navigation";
import toast from "react-hot-toast";

import { AppDispatch, RootState } from "@/redux/store";
import { clearBag } from "@/redux/bagSlice/bagSlice";
import { BagItem } from "@/interfaces/BagItem";
import { Customer, Order, WebCheckoutOrderPayload } from "@/interfaces";
import {
  addNewOrder,
  initiateKOKOPayment,
  initiatePayHerePayment,
  processDeliveryFeePrepayment as initiatePayHerePrepaidShipping,
  requestOTP,
  verifyOTP,
  generateServerOrderId,
} from "@/actions/orderAction";
import {
  calculateShippingCost,
  calculateTotal,
  calculateTotalDiscount,
} from "@/utils/bagCalculations";
import { getGuestId, addRecentOrderId } from "@/utils/guestSession";

// Payment method IDs
const PAYMENT_METHOD_IDS = {
  COD: "PM-001",
  PAYHERE: "PM-003",
  KOKO: "PM-006",
} as const;

interface PaymentTotals {
  subtotal: number;
  itemDiscount: number;
  couponDiscount: number;
  promotionDiscount: number;
  shippingFee: number;
  paymentFee: number;
  total: number;
}

interface OTPState {
  showModal: boolean;
  pendingOrder: WebCheckoutOrderPayload | null;
  isVerifying: boolean;
  isResending: boolean;
  cooldown: number;
}

interface UsePaymentOptions {
  paymentMethodId: string;
  paymentMethodName: string;
  paymentFee: number;
  merchantFee?: number;
}

interface UsePaymentReturn {
  // State
  isProcessing: boolean;
  error: string | null;
  orderId: string;
  otpState: OTPState;

  // Totals
  calculateTotals: (
    bagItems: BagItem[],
    couponDiscount: number,
    promotionDiscount: number,
    shippingFeeOverride?: number,
  ) => PaymentTotals;

  // Order building
  buildOrderPayload: (
    customer: Customer,
    bagItems: BagItem[],
    userId: string | null,
    customOrderId?: string,
    deliveryInstructions?: string,
  ) => WebCheckoutOrderPayload;

  // Payment processing
  processPayment: (order: WebCheckoutOrderPayload, customer: Customer) => Promise<void>;

  // OTP handlers
  handleOTPVerification: (otp: string) => Promise<void>;
  handleResendOTP: (phoneNumber: string) => Promise<void>;
  closeOTPModal: () => void;
  openOTPModal: () => void;
  resetOTPState: () => void;

  // Prepaid Fee state & handlers
  prepaidFeeState: {
    showModal: boolean;
    order: Order | null;
    isDismissed: boolean;
  };
  payPrepaidFeeNow: (order: Order) => Promise<void>;
  dismissPrepaidFeeModal: () => void;
}

/**
 * Helper to determine the type of operating system ordering.
 */
const getDeviceSystem = (): string => {
  if (typeof window === "undefined") return "Website";

  const userAgent = window.navigator.userAgent.toLowerCase();

  if (/android/i.test(userAgent)) return "Android Web";
  if (/ipad|iphone|ipod/.test(userAgent)) return "iOS Web";
  if (/macintosh|mac os x/i.test(userAgent)) return "Mac Web";
  if (/windows/i.test(userAgent)) return "Windows Web";
  if (/linux/i.test(userAgent)) return "Linux Web";

  return "Website";
};

/**
 * usePayment - Centralized hook for all checkout payment logic
 * Handles PayHere, KOKO, and COD payment flows using Server-Generated Order IDs
 */
export const usePayment = (options: UsePaymentOptions): UsePaymentReturn => {
  const dispatch: AppDispatch = useDispatch();
  const router = useRouter();

  const couponDiscount = useSelector(
    (state: RootState) => state.bag.couponDiscount,
  );
  const couponCode = useSelector((state: RootState) => state.bag.couponCode);

  // State
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string>("");
  const isSubmittingRef = useRef(false);
  const isVerifyingRef = useRef(false);

  // OTP state for COD
  const [otpState, setOtpState] = useState<OTPState>({
    showModal: false,
    pendingOrder: null,
    isVerifying: false,
    isResending: false,
    cooldown: 0,
  });

  const calculateTotals = useCallback(
    (
      bagItems: BagItem[],
      couponDisc: number,
      promotionDisc: number = 0,
      shippingFeeOverride?: number,
    ): PaymentTotals => {
      const itemDiscount = calculateTotalDiscount(bagItems);
      const shippingFee =
        shippingFeeOverride !== undefined
          ? shippingFeeOverride
          : calculateShippingCost(bagItems);
      const rawSubtotal = calculateTotal(bagItems);
      const netItemTotal = Math.max(0, rawSubtotal - itemDiscount - couponDisc - promotionDisc);
      const taxableBase = netItemTotal + shippingFee;
      const paymentFee = parseFloat((taxableBase * ((options.paymentFee || 0) / 100)).toFixed(2));
      const subtotal = rawSubtotal - itemDiscount + shippingFee;
      const total = taxableBase + paymentFee;

      return {
        subtotal,
        itemDiscount,
        couponDiscount: couponDisc,
        promotionDiscount: promotionDisc,
        shippingFee,
        paymentFee,
        total,
      };
    },
    [options.paymentFee],
  );

  /**
   * Build minimal checkout payload; prices, discounts, fees, totals, risk, and
   * payment status are authoritatively resolved and enforced on the server.
   */
  const buildOrderPayload = useCallback(
    (
      customer: Customer,
      bagItems: BagItem[],
      userId: string | null,
      customOrderId?: string,
      deliveryInstructions?: string,
    ): WebCheckoutOrderPayload => {
      const finalOrderId = customOrderId || activeOrderId || "PENDING";
      const hasComboItems = bagItems.some(
        (item) => Boolean(item.isComboItem) || Boolean(item.comboId),
      );
      return {
        orderId: finalOrderId,
        userId: userId || getGuestId() || "guest",
        customer,
        deliveryInstructions: deliveryInstructions?.trim() || undefined,
        items: bagItems.map((item) => ({
          itemId: item.itemId,
          variantId: item.variantId,
          size: item.size,
          quantity: item.quantity,
          ...(item.isComboItem && item.comboId
            ? { isComboItem: true, comboId: item.comboId }
            : {}),
        })),
        paymentMethod: options.paymentMethodName,
        paymentMethodId: options.paymentMethodId,
        couponCode: !hasComboItems && couponCode ? couponCode : undefined,
        from: "Website",
        sourceName: getDeviceSystem(),
      };
    },
    [activeOrderId, options.paymentMethodName, options.paymentMethodId, couponCode],
  );

  /**
   * Submit form to external payment gateway
   */
  const submitExternalForm = (
    action: string,
    payload: Record<string, string>,
  ) => {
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
   * Process PayHere Payment (server resolves authoritative order total from DB)
   */
  const processPayHere = async (order: Order | WebCheckoutOrderPayload, customer: Customer) => {
    const [firstName, ...lastNameParts] = customer.name.split(" ");
    const payload = {
      orderId: order.orderId,
      firstName,
      lastName: lastNameParts.join(" ") || firstName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      items: `${order.items.length} Products`,
    };

    const payherePayload = await initiatePayHerePayment(payload);
    return payherePayload;
  };

  /**
   * Process Prepaid Delivery Fee Payment via PayHere for High-Risk COD Orders
   */
  const processDeliveryFeePrepayment = async (order: Order, customer: Customer) => {
    const [firstName, ...lastNameParts] = customer.name.split(" ");
    return initiatePayHerePrepaidShipping(order, {
      firstName,
      lastName: lastNameParts.join(" ") || firstName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
    });
  };

  /**
   * Process KOKO Payment (server resolves authoritative order total from DB)
   */
  const processKOKO = async (order: Order | WebCheckoutOrderPayload, customer: Customer) => {
    const [firstName, ...lastNameParts] = customer.name.split(" ");
    const payload = {
      orderId: order.orderId,
      firstName,
      lastName: lastNameParts.join(" ") || firstName,
      email: customer.email,
      description: `${order.items.length} products`,
    };

    const kokoPayload = await initiateKOKOPayment(payload);
    return kokoPayload;
  };

  /**
   * Process COD Payment - initiates OTP flow with Server Order ID
   */
  const processCOD = async (order: WebCheckoutOrderPayload, customer: Customer) => {
    await requestOTP(customer.phone);

    setOtpState({
      showModal: true,
      pendingOrder: order,
      isVerifying: false,
      isResending: false,
      cooldown: 60,
    });

    // Start cooldown timer
    const timer = setInterval(() => {
      setOtpState((prev) => {
        if (prev.cooldown <= 1) {
          clearInterval(timer);
          return { ...prev, cooldown: 0 };
        }
        return { ...prev, cooldown: prev.cooldown - 1 };
      });
    }, 1000);

    toast.success("OTP sent successfully!");
  };

  /**
   * Main payment processor - fetches Server-Generated Order ID, creates server-validated order, then launches gateway
   */
  const processPayment = useCallback(
    async (orderData: WebCheckoutOrderPayload, customer: Customer) => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setIsProcessing(true);
      setError(null);

      try {
        // 1. Fetch Official Server Order ID
        const serverOrderId = await generateServerOrderId();
        setActiveOrderId(serverOrderId);

        const orderWithServerId: WebCheckoutOrderPayload = {
          ...orderData,
          orderId: serverOrderId,
        };

        // 2. Handle COD Flow
        if (options.paymentMethodId?.toUpperCase() === PAYMENT_METHOD_IDS.COD) {
          await processCOD(orderWithServerId, customer);
          return;
        }

        // 3. Create authoritative server-validated order first, then initiate IPG using server DB total
        switch (options.paymentMethodId?.toUpperCase()) {
          case PAYMENT_METHOD_IDS.KOKO: {
            const createRes = await addNewOrder(orderWithServerId);
            const serverOrder: Order = createRes?.data || (orderWithServerId as any);
            const kokoResponse = await processKOKO(serverOrder, customer);
            dispatch(clearBag());
            submitExternalForm(
              kokoResponse.actionUrl,
              kokoResponse.payload,
            );
            break;
          }

          case PAYMENT_METHOD_IDS.PAYHERE: {
            const createRes = await addNewOrder(orderWithServerId);
            const serverOrder: Order = createRes?.data || (orderWithServerId as any);
            const payhereResponse = await processPayHere(serverOrder, customer);
            dispatch(clearBag());
            submitExternalForm(
              payhereResponse.actionUrl,
              payhereResponse.payload,
            );
            break;
          }

          default:
            throw new Error("Invalid payment method selected");
        }
      } catch (err: any) {
        console.error("Payment Error:", err);
        const serverMessage =
          err?.rateLimitMessage ||
          err?.response?.data?.message ||
          err?.response?.data?.error;
        setError(serverMessage || err?.message || "Payment failed");
        toast.error(serverMessage || "Payment failed. Please try again.");
      } finally {
        isSubmittingRef.current = false;
        setIsProcessing(false);
      }
    },
    [options.paymentMethodId, dispatch],
  );

  /**
   * Handle OTP verification for COD
   */
  const handleOTPVerification = useCallback(
    async (otp: string) => {
      if (!otpState.pendingOrder || isVerifyingRef.current) return;
      isVerifyingRef.current = true;

      setOtpState((prev) => ({ ...prev, isVerifying: true }));

      try {
        await verifyOTP(otpState.pendingOrder.customer.phone, otp);

        const createRes = await addNewOrder(otpState.pendingOrder);
        const serverOrder: Order = createRes?.data || (otpState.pendingOrder as any);
        const isHighRisk =
          serverOrder.riskStatus === "HIGH_RISK" &&
          Number(serverOrder.shippingFee || 0) > 0;

        addRecentOrderId(serverOrder.orderId);
        dispatch(clearBag());

        if (isHighRisk) {
          const feeCustomer = serverOrder.customer || otpState.pendingOrder.customer;
          toast(`Order registered! Rs. ${serverOrder.shippingFee} Delivery Fee Prepayment is required for dispatch.`, {
            duration: 6000,
            icon: 'ℹ️',
          });
          setOtpState((prev) => ({ ...prev, showModal: false }));
          setPrepaidFeeState({
            showModal: true,
            order: { ...serverOrder, customer: feeCustomer },
            isDismissed: false,
          });
        } else {
          router.replace(`/checkout/success/${serverOrder.orderId}`);
        }
      } catch (err: any) {
        console.error("OTP Verification Error:", err);
        const serverMessage =
          err?.rateLimitMessage ||
          err?.response?.data?.message ||
          err?.response?.data?.error;
        toast.error(serverMessage || err?.message || "Invalid OTP");
      } finally {
        isVerifyingRef.current = false;
        setOtpState((prev) => ({ ...prev, isVerifying: false }));
      }
    },
    [otpState.pendingOrder, dispatch, router],
  );

  /**
   * Handle OTP resend
   */
  const handleResendOTP = useCallback(
    async (phoneNumber: string) => {
      setOtpState((prev) => ({ ...prev, isResending: true }));

      try {
        await requestOTP(phoneNumber);
        setOtpState((prev) => ({ ...prev, cooldown: 60 }));

        // Start cooldown timer
        const timer = setInterval(() => {
          setOtpState((prev) => {
            if (prev.cooldown <= 1) {
              clearInterval(timer);
              return { ...prev, cooldown: 0 };
            }
            return { ...prev, cooldown: prev.cooldown - 1 };
          });
        }, 1000);

        toast.success("OTP sent successfully!");
      } catch (err: any) {
        console.error("OTP Resend Error:", err);
        const serverMessage = err.rateLimitMessage || err.response?.data?.message;
        toast.error(serverMessage || err.message || "Failed to resend OTP");
      } finally {
        setOtpState((prev) => ({ ...prev, isResending: false }));
      }
    },
    [],
  );

  // Prepaid Fee state for High-Risk Decision Modal & Persistent Banner
  const [prepaidFeeState, setPrepaidFeeState] = useState<{
    showModal: boolean;
    order: Order | null;
    isDismissed: boolean;
  }>({
    showModal: false,
    order: null,
    isDismissed: false,
  });

  const payPrepaidFeeNow = useCallback(async (targetOrder: Order) => {
    if (!targetOrder) return;
    try {
      const payhereResponse = await processDeliveryFeePrepayment(targetOrder, targetOrder.customer);
      submitExternalForm(
        payhereResponse.actionUrl,
        payhereResponse.payload
      );
    } catch (err: any) {
      console.error("Delivery fee prepayment launch error:", err);
      const message =
        err?.response?.status === 429 || err?.isRateLimited
          ? err?.rateLimitMessage || err?.response?.data?.message || err?.message
          : "Failed to launch delivery fee prepayment. Please try again.";
      toast.error(message);
    }
  }, []);

  const dismissPrepaidFeeModal = useCallback(() => {
    setPrepaidFeeState((prev) => {
      if (prev.order?.orderId) {
        router.replace(`/checkout/success/${prev.order.orderId}?prepaidPending=true`);
      }
      return {
        ...prev,
        showModal: false,
        isDismissed: true,
      };
    });
  }, [router]);

  const closeOTPModal = useCallback(() => {
    setOtpState((prev) => ({ ...prev, showModal: false }));
  }, []);

  const openOTPModal = useCallback(() => {
    setOtpState((prev) => ({ ...prev, showModal: true }));
  }, []);

  const resetOTPState = useCallback(() => {
    setOtpState({
      showModal: false,
      pendingOrder: null,
      isVerifying: false,
      isResending: false,
      cooldown: 0,
    });
  }, []);

  return {
    isProcessing,
    error,
    orderId: activeOrderId,
    otpState,
    calculateTotals,
    buildOrderPayload,
    processPayment,
    handleOTPVerification,
    handleResendOTP,
    closeOTPModal,
    openOTPModal,
    resetOTPState,
    prepaidFeeState,
    payPrepaidFeeNow,
    dismissPrepaidFeeModal,
  };
};
