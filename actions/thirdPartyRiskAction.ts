export interface CustomerFormData {
  phone: string;
  email: string;
  first_name: string;
  last_name: string;
  address: string;
  city: string;
  zip: string;
}

export interface FraudEngineResult {
  fraudScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | "BYPASSED" | "UNKNOWN";
  lineType: string;
  carrier: string;
  isValidPhone: boolean;
  isPrepaidPhone: boolean;
  isDisposibleEmail: boolean;
  reasons: string[];
  actionRequired: "PROCEED" | "REQUIRE_PREPAID_DELIVERY" | "BLOCK";
  internalHistoryScore?: number;
  externalRiskScore?: number;
  isHighRisk?: boolean;
  noticeMessage?: string;
}

export type CompositeRiskResult = FraudEngineResult;
