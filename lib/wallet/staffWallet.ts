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

export interface StaffStudentWalletItem {
  student_id: string;
  full_name: string;
  email: string;
  wallet_id: string | null;
  balance: number;
  pending_change_amount: number | null;
  total_received: number;
  currency: string;
}

export interface StaffWalletTransactionItem {
  transaction_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  staff_name: string;
  created_by_self: boolean;
  entry_type: WalletEntryType;
  direction: WalletTransactionDirection;
  status: WalletTransactionStatus;
  amount: number | null;
  amount_hidden: boolean;
  payment_mode: WalletPaymentMode | null;
  description: string;
  reference_code: string | null;
  created_at: string;
  updated_at: string;
}

interface RawStaffStudentRow {
  student_id: string;
  full_name: string;
  email: string;
  wallet_id: string | null;
  balance: string | number;
  pending_change_amount: string | number | null;
  total_received: string | number;
  currency: string;
}

interface RawStaffTxRow {
  transaction_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  staff_name: string;
  created_by_self: boolean;
  entry_type: WalletEntryType;
  direction: WalletTransactionDirection;
  status: WalletTransactionStatus;
  amount: string | number | null;
  amount_hidden: boolean;
  payment_mode: WalletPaymentMode | null;
  description: string;
  reference_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedStaffUser {
  id: string;
  email: string | null;
  fullName: string | null;
  role: "staff" | "admin";
}

export interface StaffWalletInitialData {
  staff: AuthenticatedStaffUser;
  students: StaffStudentWalletItem[];
  transactions: StaffWalletTransactionItem[];
  migrationPending: boolean;
  errorMessage: string | null;
}

export type StaffWalletLoadResult =
  | { status: "ok"; data: StaffWalletInitialData }
  | { status: "redirect"; destination: string };

export function normalizeStaffStudent(
  row: RawStaffStudentRow
): StaffStudentWalletItem {
  return {
    ...row,
    balance: toNumericAmount(row.balance),
    pending_change_amount:
      row.pending_change_amount === null ||
      row.pending_change_amount === undefined
        ? null
        : toNumericAmount(row.pending_change_amount),
    total_received: toNumericAmount(row.total_received),
  };
}

export function normalizeStaffTransaction(
  row: RawStaffTxRow
): StaffWalletTransactionItem {
  const hidden = Boolean(row.amount_hidden);
  return {
    ...row,
    created_by_self: Boolean(row.created_by_self),
    amount_hidden: hidden,
    amount:
      hidden || row.amount === null || row.amount === undefined
        ? null
        : toNumericAmount(row.amount),
  };
}

function isMissingRpcError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "PGRST202" ||
    error.code === "42883" ||
    Boolean(error.message?.includes("Could not find the function"))
  );
}

/**
 * Verifies the authenticated Supabase session and confirms the caller holds
 * 'staff' or 'admin' role in public.profiles. Never trusts client role input.
 */
export async function loadStaffWalletConsoleData(): Promise<StaffWalletLoadResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      status: "redirect",
      destination: "/login/staff",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle<{ role: string; full_name: string | null }>();

  if (profileError || !profile) {
    return {
      status: "redirect",
      destination: "/login/staff?error=profile",
    };
  }

  if (profile.role === "student") {
    return {
      status: "redirect",
      destination: "/student/dashboard",
    };
  }

  if (profile.role !== "staff" && profile.role !== "admin") {
    return {
      status: "redirect",
      destination: "/login/staff?error=forbidden",
    };
  }

  const staff: AuthenticatedStaffUser = {
    id: user.id,
    email: user.email ?? null,
    fullName: profile.full_name,
    role: profile.role,
  };

  // Staff must supply >= 2 characters to search students; only admin browses with empty query.
  const [studentsRes, transactionsRes] = await Promise.all([
    staff.role === "admin"
      ? supabase.rpc("staff_search_students", { p_query: "" })
      : Promise.resolve({ data: [], error: null }),
    supabase.rpc("staff_list_wallet_transactions", {
      p_status: null,
      p_limit: 50,
    }),
  ]);

  const rawStudents = (
    Array.isArray(studentsRes.data) ? studentsRes.data : []
  ) as RawStaffStudentRow[];
  const rawTransactions = (
    Array.isArray(transactionsRes.data) ? transactionsRes.data : []
  ) as RawStaffTxRow[];

  if (studentsRes.error || transactionsRes.error) {
    const missingRpc =
      isMissingRpcError(studentsRes.error) ||
      isMissingRpcError(transactionsRes.error);

    if (process.env.NODE_ENV === "development") {
      console.error("[staffWallet] Initial RPC load error:", {
        studentsError: studentsRes.error?.message,
        transactionsError: transactionsRes.error?.message,
      });
    }

    return {
      status: "ok",
      data: {
        staff,
        students: rawStudents.map(normalizeStaffStudent),
        transactions: rawTransactions.map(normalizeStaffTransaction),
        migrationPending: missingRpc,
        errorMessage: missingRpc
          ? "Staff wallet database functions are not applied yet. Please approve and apply supabase/migrations/20261222113000_create_staff_wallet_rpcs.sql to enable live wallet operations."
          : "Unable to load staff wallet records right now. Please refresh and try again.",
      },
    };
  }

  return {
    status: "ok",
    data: {
      staff,
      students: rawStudents.map(normalizeStaffStudent),
      transactions: rawTransactions.map(normalizeStaffTransaction),
      migrationPending: false,
      errorMessage: null,
    },
  };
}
