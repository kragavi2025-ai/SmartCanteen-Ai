export type WalletTransactionDirection = "credit" | "debit";
export type WalletEntryType =
  | "change_credit"
  | "order_debit"
  | "refund"
  | "adjustment";
export type WalletTransactionStatus = "pending" | "credited" | "refunded";
export type WalletPaymentMode = "cash" | "upi" | "wallet";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

export function formatINR(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return inrFormatter.format(safeAmount);
}

export function formatTransactionDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  return dateFormatter.format(parsed);
}

export const ENTRY_TYPE_LABELS: Record<WalletEntryType, string> = {
  change_credit: "Change Credit",
  order_debit: "Order Payment",
  refund: "Refund",
  adjustment: "Adjustment",
};

export const PAYMENT_MODE_LABELS: Record<WalletPaymentMode, string> = {
  cash: "Cash",
  upi: "UPI",
  wallet: "Wallet",
};

export const TRANSACTION_STATUS_LABELS: Record<
  WalletTransactionStatus,
  string
> = {
  pending: "Pending",
  credited: "Credited",
  refunded: "Refunded",
};

export function toNumericAmount(value: string | number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
