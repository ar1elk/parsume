// ==========================================================================
// Grow (Meshulam) Payment Processor — API Types
// Docs: https://grow-il.readme.io/reference/introduction
// All requests use multipart/form-data, not JSON.
// ==========================================================================

// ── Enums ──────────────────────────────────────────────

export enum GrowChargeType {
  REGULAR = 1,
}

export enum GrowPaymentType {
  DIRECT_DEBIT = 1,
  REGULAR = 2,
  PAYMENTS = 4,
}

export enum GrowDirectDebitStatus {
  ACTIVE = 1,
  CANCELED = 2,
}

/** What the payment is for — passed via cField3 through the payment flow. */
export enum PaymentPurpose {
  CHECKOUT = 'checkout',
  WALLET_TOP_UP = 'wallet_top_up',
}

// ── Request Types ──────────────────────────────────────

export interface GrowCreatePaymentParams {
  pageCode: string;
  userId: string;
  apiKey: string;
  chargeType: GrowChargeType;
  sum: number;
  successUrl: string;
  cancelUrl: string;
  description: string;
  notifyUrl: string;
  saveCardToken?: number;
  'pageField[fullName]'?: string;
  'pageField[phone]'?: string;
  'pageField[email]'?: string;
  cField1?: string;
  cField2?: string;
  cField3?: string;
  cField4?: string;
  cField5?: string;
}

export interface GrowTokenChargeParams {
  cardToken: string;
  userId: string;
  sum: number;
  description: string;
  paymentType: GrowPaymentType;
  'pageField[fullName]'?: string;
  'pageField[phone]'?: string;
  'pageField[email]'?: string;
  transactionUniqueIdentifier: string;
}

export interface GrowUpdateDirectDebitParams {
  userId: string;
  transactionToken: string;
  transactionId: string;
  asmachta: string;
  changeStatus?: GrowDirectDebitStatus;
  sum?: number;
  paymentNum?: number;
  chargeDay?: number;
}

export interface GrowApproveTransactionParams {
  pageCode: string;
  apiKey: string;
  transactionId: string;
  transactionToken: string;
  transactionTypeId: number;
  paymentType: number;
  sum: number;
  firstPaymentSum: number;
  periodicalPaymentSum: number;
  paymentsNum: number;
  allPaymentsNum: number;
  paymentDate: string;
  asmachta: string;
  description: string;
  fullName: string;
  payerPhone: string;
  payerEmail: string;
  cardSuffix: string;
  cardType: string;
  cardTypeCode: number;
  cardBrand: string;
  cardBrandCode: number;
  cardExp: string;
  processId: string;
  processToken: string;
}

// ── Response Types ─────────────────────────────────────

export interface GrowCreatePaymentResponse {
  status: number;
  err: string;
  data: {
    processId: number;
    processToken: string;
    url: string;
  };
}

export interface GrowTokenChargeResponse {
  status: number;
  err: string;
  data: {
    transactionId: number;
    transactionToken: string;
    asmachta: string;
    cardToken?: string;
  };
}

export interface GrowGetPaymentProcessInfoParams {
  pageCode: string;
  processId: string;
  processToken: string;
}

export interface GrowGetPaymentProcessInfoResponse {
  status: number;
  err: string;
  data: {
    processId: number;
    processToken: string;
    sum: string;
    statusCode: string;
    transactionId: string;
    transactionToken: string;
  };
}

export interface GrowUpdateDirectDebitResponse {
  status: number;
  err: string;
}

export interface GrowApproveTransactionResponse {
  status: number;
  err: string;
}

// ── Webhook Payload ────────────────────────────────────

export interface GrowWebhookData {
  asmachta: string;
  cardSuffix: string;
  cardType: string;
  cardTypeCode: string;
  cardBrand: string;
  cardBrandCode: string;
  cardExp: string;
  sum: string;
  status: string;
  statusCode: string;
  transactionId: string;
  transactionToken: string;
  transactionTypeId: string;
  paymentType: string;
  firstPaymentSum: string;
  periodicalPaymentSum: string;
  paymentsNum: string;
  allPaymentsNum: string;
  paymentDate: string;
  description: string;
  fullName: string;
  payerPhone: string;
  payerEmail: string;
  processId: string;
  processToken: string;
  cardToken?: string;
  customFields: {
    cField1?: string;
    cField2?: string;
    cField3?: string;
    cField4?: string;
    cField5?: string;
  };
}

export interface GrowWebhookPayload {
  err: string;
  status: string;
  data: GrowWebhookData;
}
