import { Customer } from "./Customer";
import { OrderItem } from "./BaseItem";

export interface Order {
  orderId: string | null;
  paymentId: string;
  items: OrderItem[];
  paymentStatus: string;
  paymentMethod: string;
  paymentMethodId?: string;
  customer: Customer;
  status: string;
  discount: number;
  fee?: number;
  shippingFee?: number;
  transactionFeeCharge?: number;
  total?: number;
  paidAmount?: number;
  refundedAmount?: number;
  netTotal?: number;
  balanceDue?: number;
  from: string;
  sourceName?: string;
  deliveryInstructions?: string;
  userId?: string;

  couponCode?: string;
  couponDiscount?: number;
  promotionDiscount?: number;
  appliedPromotionId?: string;
  appliedPromotionIds?: string[]; // All stacked promotion IDs

  trackingNumber?: string;
  courier?: string; // e.g. "Domex"

  // Anti-Spam & Risk Protection
  riskStatus?: "NORMAL" | "HIGH_RISK";
  ipqsFraudScore?: number;
  ipqsRiskLevel?: string;
  ipqsLineType?: string;
  ipqsReasons?: string[];
  deliveryFeePrepaid?: boolean;
  deliveryFeeTxnId?: string;
  returns?: any[];
  creditNotes?: any[];
  exchanges?: any[];

  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface WebCheckoutOrderItem {
  itemId: string;
  variantId?: string;
  size: string;
  quantity: number;
  comboId?: string;
  isComboItem?: boolean;
}

export interface WebCheckoutOrderPayload {
  orderId: string;
  userId?: string;
  customer: Customer;
  deliveryInstructions?: string;
  items: WebCheckoutOrderItem[];
  paymentMethod: string;
  paymentMethodId: string;
  couponCode?: string;
  from: string;
  sourceName?: string;
}
