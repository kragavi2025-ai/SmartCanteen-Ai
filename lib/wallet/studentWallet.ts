import { createClient } from "@/lib/supabase/server";
import {
  toNumericAmount,
  type WalletEntryType,
  type WalletPaymentMode,
  type WalletTransactionDirection,
  type WalletTransactionStatus,
} from "./format";

export {
  ENTRY_TYPE_LABELS,
  PAYMENT_MODE_LABELS,
  TRANSACTION_STATUS_LABELS,
  formatINR,
  formatTransactionDate,
  type WalletEntryType,
  type WalletPaymentMode,
  type WalletTransactionDirection,
  type WalletTransactionStatus,
} from "./format";

export interface StudentProfileRow {
  role: string;
  full_name: string | null;
}

export interface WalletSummary {
  id: string;
  student_id: string;
  balance: number;
  pending_change_amount: number;
  total_received: number;
  currency: "INR";
  created_at: string;
  updated_at: string;
}

export interface WalletTransaction {
  id: string;
  wallet_id: string;
  student_id: string;
  direction: WalletTransactionDirection;
  entry_type: WalletEntryType;
  status: WalletTransactionStatus;
  amount: number;
  payment_mode: WalletPaymentMode | null;
  description: string;
  reference_code: string | null;
  related_transaction_id: string | null;
  created_at: string;
  updated_at: string;
}

interface RawWalletRow {
  id: string;
  student_id: string;
  balance: string | number;
  pending_change_amount: string | number;
  total_received: string | number;
  currency: "INR";
  created_at: string;
  updated_at: string;
}

interface RawWalletTransactionRow {
  id: string;
  wallet_id: string;
  student_id: string;
  direction: WalletTransactionDirection;
  entry_type: WalletEntryType;
  status: WalletTransactionStatus;
  amount: string | number;
  payment_mode: WalletPaymentMode | null;
  description: string;
  reference_code: string | null;
  related_transaction_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedStudent {
  id: string;
  email: string | null;
  fullName: string | null;
  role: "student";
}

export type StudentAuthResult =
  | { status: "ok"; student: AuthenticatedStudent }
  | { status: "redirect"; destination: string };

export interface StudentWalletData {
  student: AuthenticatedStudent;
  wallet: WalletSummary | null;
  transactions: WalletTransaction[];
  errorMessage: string | null;
}

export type StudentWalletResult =
  | { status: "ok"; data: StudentWalletData }
  | { status: "redirect"; destination: string };

function normalizeWallet(row: RawWalletRow): WalletSummary {
  return {
    ...row,
    balance: toNumericAmount(row.balance),
    pending_change_amount: toNumericAmount(row.pending_change_amount),
    total_received: toNumericAmount(row.total_received),
  };
}

function normalizeTransaction(row: RawWalletTransactionRow): WalletTransaction {
  return {
    ...row,
    amount: toNumericAmount(row.amount),
  };
}

/**
 * Verifies the authenticated Supabase session and confirms the user's role in
 * public.profiles is strictly 'student'. Never accepts a user ID from client input.
 */
async function loadVerifiedStudentContext() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      status: "redirect" as const,
      destination: "/login/student",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle<StudentProfileRow>();

  if (profileError || !profile) {
    return {
      status: "redirect" as const,
      destination: "/login/student?error=profile",
    };
  }

  if (profile.role === "staff") {
    return {
      status: "redirect" as const,
      destination: "/login/staff?error=forbidden",
    };
  }

  if (profile.role === "admin") {
    return {
      status: "redirect" as const,
      destination: "/login/admin?error=forbidden",
    };
  }

  if (profile.role !== "student") {
    return {
      status: "redirect" as const,
      destination: "/login/student?error=forbidden",
    };
  }

  return {
    status: "ok" as const,
    supabase,
    student: {
      id: user.id,
      email: user.email ?? null,
      fullName: profile.full_name,
      role: "student" as const,
    },
  };
}

/**
 * Internal read-only loader shared by dashboard overview and full wallet history.
 * Strictly scopes queries to the authenticated student's verified auth.uid().
 */
async function fetchStudentWalletData(
  transactionLimit?: number
): Promise<StudentWalletResult> {
  const ctx = await loadVerifiedStudentContext();
  if (ctx.status === "redirect") {
    return ctx;
  }

  const { supabase, student } = ctx;

  const walletQuery = supabase
    .from("wallets")
    .select(
      "id, student_id, balance, pending_change_amount, total_received, currency, created_at, updated_at"
    )
    .eq("student_id", student.id)
    .maybeSingle<RawWalletRow>();

  let transactionsQuery = supabase
    .from("wallet_transactions")
    .select(
      "id, wallet_id, student_id, direction, entry_type, status, amount, payment_mode, description, reference_code, related_transaction_id, created_at, updated_at"
    )
    .eq("student_id", student.id)
    .order("created_at", { ascending: false });

  if (typeof transactionLimit === "number" && transactionLimit > 0) {
    transactionsQuery = transactionsQuery.limit(transactionLimit);
  }

  const [walletRes, transactionsRes] = await Promise.all([
    walletQuery,
    transactionsQuery.returns<RawWalletTransactionRow[]>(),
  ]);

  if (walletRes.error || transactionsRes.error) {
    if (process.env.NODE_ENV === "development") {
      console.error("[studentWallet] Failed to load wallet data:", {
        walletError: walletRes.error?.message,
        transactionsError: transactionsRes.error?.message,
      });
    }

    return {
      status: "ok",
      data: {
        student,
        wallet: walletRes.data ? normalizeWallet(walletRes.data) : null,
        transactions: (transactionsRes.data ?? []).map(normalizeTransaction),
        errorMessage:
          "Unable to load complete wallet data right now. Please refresh the page or try again shortly.",
      },
    };
  }

  return {
    status: "ok",
    data: {
      student,
      wallet: walletRes.data ? normalizeWallet(walletRes.data) : null,
      transactions: (transactionsRes.data ?? []).map(normalizeTransaction),
      errorMessage: null,
    },
  };
}

/**
 * Fetches the authenticated student's wallet summary and recent transactions
 * for `/student/dashboard`.
 */
export async function getStudentWalletOverview(
  recentLimit = 5
): Promise<StudentWalletResult> {
  return fetchStudentWalletData(recentLimit);
}

/**
 * Fetches the authenticated student's wallet summary and complete transaction
 * history for `/student/wallet`.
 */
export async function getStudentWalletHistory(): Promise<StudentWalletResult> {
  return fetchStudentWalletData();
}
