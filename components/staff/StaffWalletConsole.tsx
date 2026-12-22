"use client";

import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  BanknoteIcon,
  CheckIcon,
  HistoryIcon,
  SmartphoneIcon,
  WalletIcon,
} from "@/components/Icons";
import { AlertCircleIcon, InfoIcon } from "@/components/auth/AuthIcons";
import {
  ENTRY_TYPE_LABELS,
  PAYMENT_MODE_LABELS,
  TRANSACTION_STATUS_LABELS,
  formatINR,
  formatTransactionDate,
  toNumericAmount,
  type WalletPaymentMode,
  type WalletTransactionStatus,
} from "@/lib/wallet/format";
import type {
  StaffStudentWalletItem,
  StaffWalletTransactionItem,
} from "@/lib/wallet/staffWallet";

type StatusFilter = "all" | WalletTransactionStatus;

const STATUS_BADGE_STYLES: Record<WalletTransactionStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  credited: "border-accent-100 bg-accent-50 text-accent-600",
  refunded: "border-slate-200 bg-slate-100 text-slate-700",
};

interface BannerState {
  kind: "success" | "error";
  message: string;
}

interface StaffWalletConsoleProps {
  callerRole: "staff" | "admin";
  initialStudents: StaffStudentWalletItem[];
  initialTransactions: StaffWalletTransactionItem[];
  migrationPending: boolean;
  initialError: string | null;
}

function generateIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `sc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function friendlyRpcError(
  error: { code?: string; message?: string } | null,
  fallback: string
): string {
  if (!error?.message) return fallback;
  if (error.code === "PGRST202" || error.code === "42883") {
    return "Required wallet RPC function is not yet applied in Supabase.";
  }
  // Surface controlled validation/authorization messages raised by our RPCs.
  return error.message;
}

export function StaffWalletConsole({
  callerRole,
  initialStudents,
  initialTransactions,
  migrationPending,
  initialError,
}: StaffWalletConsoleProps) {
  const searchInputId = useId();
  const amountInputId = useId();
  const descInputId = useId();
  const refInputId = useId();

  const [students, setStudents] =
    useState<StaffStudentWalletItem[]>(initialStudents);
  const [transactions, setTransactions] =
    useState<StaffWalletTransactionItem[]>(initialTransactions);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudents[0]?.student_id ?? ""
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<"cash" | "upi">("cash");
  const [description, setDescription] = useState("");
  const [referenceCode, setReferenceCode] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [isRefreshingTx, setIsRefreshingTx] = useState(false);

  // Per-row action UI state (approve verification / reject reason)
  const [activeActionTxId, setActiveActionTxId] = useState<string | null>(null);
  const [activeActionType, setActiveActionType] = useState<
    "approve" | "reject" | null
  >(null);
  const [verifyAmountInput, setVerifyAmountInput] = useState("");
  const [actionNote, setActionNote] = useState("");
  const [busyTxId, setBusyTxId] = useState<string | null>(null);

  const [banner, setBanner] = useState<BannerState | null>(
    initialError ? { kind: "error", message: initialError } : null
  );

  const selectedStudent = useMemo(
    () => students.find((s) => s.student_id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const filteredTransactions = useMemo(() => {
    if (statusFilter === "all") return transactions;
    return transactions.filter((tx) => tx.status === statusFilter);
  }, [transactions, statusFilter]);

  const pendingCount = useMemo(
    () => transactions.filter((tx) => tx.status === "pending").length,
    [transactions]
  );

  async function refreshStudents(queryToUse: string) {
    const trimmed = queryToUse.trim();
    if (callerRole === "staff" && trimmed.length < 2) {
      setStudents([]);
      return;
    }

    const supabase = createClient();
    const { data, error } = await supabase.rpc("staff_search_students", {
      p_query: trimmed,
    });

    if (error) {
      throw error;
    }

    const normalized: StaffStudentWalletItem[] = (data ?? []).map(
      (row: {
        student_id: string;
        full_name: string;
        email: string;
        wallet_id: string | null;
        balance: string | number;
        pending_change_amount: string | number | null;
        total_received: string | number;
        currency: string;
      }) => ({
        ...row,
        balance: toNumericAmount(row.balance),
        pending_change_amount:
          row.pending_change_amount === null ||
          row.pending_change_amount === undefined
            ? null
            : toNumericAmount(row.pending_change_amount),
        total_received: toNumericAmount(row.total_received),
      })
    );

    setStudents(normalized);
    if (
      normalized.length > 0 &&
      !normalized.some((s) => s.student_id === selectedStudentId)
    ) {
      setSelectedStudentId(normalized[0].student_id);
    } else if (normalized.length === 0) {
      setSelectedStudentId("");
    }
  }

  async function refreshTransactions() {
    setIsRefreshingTx(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc(
        "staff_list_wallet_transactions",
        {
          p_status: null,
          p_limit: 50,
        }
      );

      if (error) {
        throw error;
      }

      const normalized: StaffWalletTransactionItem[] = (data ?? []).map(
        (row: {
          transaction_id: string;
          student_id: string;
          student_name: string;
          student_email: string;
          staff_name: string;
          created_by_self: boolean;
          entry_type: StaffWalletTransactionItem["entry_type"];
          direction: StaffWalletTransactionItem["direction"];
          status: WalletTransactionStatus;
          amount: string | number | null;
          amount_hidden: boolean;
          payment_mode: WalletPaymentMode | null;
          description: string;
          reference_code: string | null;
          created_at: string;
          updated_at: string;
        }) => {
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
      );

      setTransactions(normalized);
    } finally {
      setIsRefreshingTx(false);
    }
  }

  async function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSearching || migrationPending) return;

    const trimmed = searchQuery.trim();
    if (callerRole === "staff" && trimmed.length < 2) {
      setBanner({
        kind: "error",
        message:
          "Please enter at least 2 characters of the student's name or email to search.",
      });
      return;
    }

    setIsSearching(true);
    setBanner(null);
    try {
      await refreshStudents(trimmed);
    } catch (err) {
      setBanner({
        kind: "error",
        message: friendlyRpcError(
          err as { code?: string; message?: string },
          "Unable to search students right now."
        ),
      });
    } finally {
      setIsSearching(false);
    }
  }

  async function handleCreatePendingChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating || migrationPending) return;
    setBanner(null);

    if (!selectedStudent) {
      setBanner({
        kind: "error",
        message: "Please search and select a student first.",
      });
      return;
    }

    if (!selectedStudent.wallet_id) {
      setBanner({
        kind: "error",
        message:
          "This student does not have an initialized wallet yet. Please contact an administrator.",
      });
      return;
    }

    const parsedAmount = Number(amount);
    if (
      !amount.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > 50000
    ) {
      setBanner({
        kind: "error",
        message: "Enter a valid change amount between ₹0.01 and ₹50,000.00.",
      });
      return;
    }

    if (Math.round(parsedAmount * 100) !== parsedAmount * 100) {
      setBanner({
        kind: "error",
        message: "Amount can have at most 2 decimal places.",
      });
      return;
    }

    const trimmedDesc = description.trim();
    if (trimmedDesc.length < 3 || trimmedDesc.length > 250) {
      setBanner({
        kind: "error",
        message: "Description must be between 3 and 250 characters.",
      });
      return;
    }

    setIsCreating(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("staff_create_pending_change", {
        p_student_id: selectedStudent.student_id,
        p_amount: Number(parsedAmount.toFixed(2)),
        p_payment_mode: paymentMode,
        p_description: trimmedDesc,
        p_reference_code: referenceCode.trim() || null,
        p_idempotency_key: idempotencyKeyRef.current,
      });

      if (error) {
        setBanner({
          kind: "error",
          message: friendlyRpcError(
            error,
            "Failed to create pending change transaction."
          ),
        });
        return;
      }

      setAmount("");
      setDescription("");
      setReferenceCode("");
      idempotencyKeyRef.current = generateIdempotencyKey();

      await Promise.all([refreshStudents(searchQuery), refreshTransactions()]);
      setStatusFilter("pending");

      setBanner({
        kind: "success",
        message:
          callerRole === "staff"
            ? `Pending change of ${formatINR(parsedAmount)} recorded for ${selectedStudent.full_name}. Another staff member or an administrator must verify and approve it.`
            : `Pending change of ${formatINR(parsedAmount)} recorded for ${selectedStudent.full_name}. Verify and approve it from the pending list below.`,
      });
    } catch (err) {
      setBanner({
        kind: "error",
        message: friendlyRpcError(
          err as { code?: string; message?: string },
          "Unable to reach the server to create the pending change."
        ),
      });
    } finally {
      setIsCreating(false);
    }
  }

  function openActionPanel(
    tx: StaffWalletTransactionItem,
    type: "approve" | "reject"
  ) {
    setActiveActionTxId(tx.transaction_id);
    setActiveActionType(type);
    // Blind amount verification: keep blank so staff must manually enter received amount.
    setVerifyAmountInput("");
    setActionNote("");
    setBanner(null);
  }

  function closeActionPanel() {
    setActiveActionTxId(null);
    setActiveActionType(null);
    setVerifyAmountInput("");
    setActionNote("");
  }

  async function handleConfirmApprove(tx: StaffWalletTransactionItem) {
    if (busyTxId) return;

    const verifiedAmount = Number(verifyAmountInput);
    if (!Number.isFinite(verifiedAmount) || verifiedAmount <= 0) {
      setBanner({
        kind: "error",
        message: "Enter the exact received amount to verify before approving.",
      });
      return;
    }

    setBusyTxId(tx.transaction_id);
    setBanner(null);
    try {
      const supabase = createClient();
      const { data: approveData, error } = await supabase.rpc(
        "staff_approve_pending_change",
        {
          p_transaction_id: tx.transaction_id,
          p_expected_amount: Number(verifiedAmount.toFixed(2)),
          p_note: actionNote.trim() || null,
        }
      );

      if (error) {
        setBanner({
          kind: "error",
          message: friendlyRpcError(
            error,
            "Unable to approve this pending transaction."
          ),
        });
        return;
      }

      const approvedRow = Array.isArray(approveData) ? approveData[0] : null;
      const creditedAmount =
        approvedRow && approvedRow.amount !== undefined
          ? toNumericAmount(approvedRow.amount)
          : verifiedAmount;

      closeActionPanel();
      await Promise.all([refreshStudents(searchQuery), refreshTransactions()]);
      setBanner({
        kind: "success",
        message: `Approved and credited ${formatINR(creditedAmount)} to ${tx.student_name}'s wallet.`,
      });
    } catch (err) {
      setBanner({
        kind: "error",
        message: friendlyRpcError(
          err as { code?: string; message?: string },
          "Unable to approve transaction right now."
        ),
      });
    } finally {
      setBusyTxId(null);
    }
  }

  async function handleConfirmReject(tx: StaffWalletTransactionItem) {
    if (busyTxId) return;

    const trimmedReason = actionNote.trim();
    if (trimmedReason.length < 5) {
      setBanner({
        kind: "error",
        message:
          "Please provide a clear reason (at least 5 characters) before rejecting or refunding.",
      });
      return;
    }

    setBusyTxId(tx.transaction_id);
    setBanner(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("staff_reject_pending_change", {
        p_transaction_id: tx.transaction_id,
        p_reason: trimmedReason,
      });

      if (error) {
        setBanner({
          kind: "error",
          message: friendlyRpcError(
            error,
            "Unable to reject or refund this transaction."
          ),
        });
        return;
      }

      closeActionPanel();
      await Promise.all([refreshStudents(searchQuery), refreshTransactions()]);
      setBanner({
        kind: "success",
        message: `${tx.status === "pending" ? "Rejected" : "Refunded"} transaction for ${tx.student_name}.`,
      });
    } catch (err) {
      setBanner({
        kind: "error",
        message: friendlyRpcError(
          err as { code?: string; message?: string },
          "Unable to update transaction right now."
        ),
      });
    } finally {
      setBusyTxId(null);
    }
  }

  return (
    <div className="space-y-8">
      {migrationPending && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800"
        >
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <span className="font-semibold">Migration awaiting approval:</span>{" "}
            Apply{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px]">
              supabase/migrations/20261222113000_create_staff_wallet_rpcs.sql
            </code>{" "}
            in Supabase after reviewing it to activate live staff RPC actions.
          </p>
        </div>
      )}

      {banner && (
        <div
          role={banner.kind === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm leading-relaxed ${
            banner.kind === "success"
              ? "border-accent-100 bg-accent-50 text-accent-600"
              : "border-red-200 bg-red-50/80 text-red-700"
          }`}
        >
          {banner.kind === "success" ? (
            <CheckIcon className="mt-0.5 h-4.5 w-4.5 shrink-0" />
          ) : (
            <AlertCircleIcon className="mt-0.5 h-4.5 w-4.5 shrink-0" />
          )}
          <p>{banner.message}</p>
        </div>
      )}

      {/* Top workspace: Student Search + Selected Wallet / Pending Change Form */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Search & select student */}
        <section
          aria-label="Search students"
          className="flex flex-col rounded-2xl border border-slate-200/90 bg-white shadow-xs lg:col-span-5"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold tracking-tight text-navy-900">
              Find Student
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {callerRole === "admin"
                ? "Search by full name or email"
                : "Enter at least 2 characters (emails masked for privacy)"}
            </p>

            <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-2">
              <label htmlFor={searchInputId} className="sr-only">
                Search students by name or email
              </label>
              <input
                id={searchInputId}
                type="search"
                value={searchQuery}
                disabled={migrationPending}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name or email..."
                className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300/90 bg-white px-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 disabled:bg-slate-50"
              />
              <button
                type="submit"
                disabled={isSearching || migrationPending}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 px-4 text-xs font-medium text-white transition-colors hover:bg-navy-800 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSearching ? "Searching..." : "Search"}
              </button>
            </form>
          </div>

          <div className="max-h-[340px] flex-1 overflow-y-auto divide-y divide-slate-100">
            {students.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                {migrationPending
                  ? "Student directory loads once the RPC migration is applied."
                  : callerRole === "staff" && searchQuery.trim().length < 2
                    ? "Enter at least 2 characters and click Search to find a student."
                    : "No matching student profiles found."}
              </div>
            ) : (
              students.map((student) => {
                const isSelected = student.student_id === selectedStudentId;
                return (
                  <button
                    key={student.student_id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(student.student_id);
                      idempotencyKeyRef.current = generateIdempotencyKey();
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors cursor-pointer sm:px-6 ${
                      isSelected
                        ? "bg-accent-50/70 ring-1 ring-inset ring-accent-500/25"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-navy-900">
                        {student.full_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {student.email}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs font-semibold text-navy-900 tabular-nums">
                        {formatINR(student.balance)}
                      </p>
                      <p className="text-[11px] text-amber-700 tabular-nums">
                        {student.pending_change_amount === null
                          ? "Pending hidden"
                          : student.pending_change_amount > 0
                            ? `${formatINR(student.pending_change_amount)} pending`
                            : "No pending"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Selected student wallet + create pending change form */}
        <section
          aria-label="Create pending change credit"
          className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-100 bg-accent-50 text-accent-600">
                <WalletIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold tracking-tight text-navy-900">
                  {selectedStudent
                    ? selectedStudent.full_name
                    : "Select a Student"}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedStudent
                    ? selectedStudent.email
                    : "Choose a student on the left to record remaining change."}
                </p>
              </div>
            </div>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
              Pending Credit Entry
            </span>
          </div>

          {/* Live selected student wallet stats */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-navy-900/10 bg-navy-900 px-3.5 py-3 text-white">
              <p className="text-[11px] font-medium text-slate-300">Balance</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums sm:text-base">
                {selectedStudent ? formatINR(selectedStudent.balance) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-3">
              <p className="text-[11px] font-medium text-amber-800">Pending</p>
              <p className="mt-1 font-mono text-sm font-semibold text-amber-900 tabular-nums sm:text-base">
                {selectedStudent
                  ? selectedStudent.pending_change_amount === null
                    ? "Hidden"
                    : formatINR(selectedStudent.pending_change_amount)
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-accent-100 bg-accent-50/70 px-3.5 py-3">
              <p className="text-[11px] font-medium text-accent-600">
                Received
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-navy-900 tabular-nums sm:text-base">
                {selectedStudent
                  ? formatINR(selectedStudent.total_received)
                  : "—"}
              </p>
            </div>
          </div>

          {/* Create pending change form */}
          <form
            onSubmit={handleCreatePendingChange}
            noValidate
            className="mt-6 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={amountInputId}
                  className="block text-xs font-medium text-navy-900"
                >
                  Remaining Change Amount (₹)
                </label>
                <input
                  id={amountInputId}
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="50000"
                  disabled={!selectedStudent || isCreating || migrationPending}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300/90 bg-white px-3 font-mono text-sm text-navy-900 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 disabled:bg-slate-50"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-navy-900">
                  Payment Mode
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!selectedStudent || isCreating || migrationPending}
                    onClick={() => setPaymentMode("cash")}
                    aria-pressed={paymentMode === "cash"}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      paymentMode === "cash"
                        ? "border-navy-900 bg-navy-900 text-white"
                        : "border-slate-300/90 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <BanknoteIcon className="h-3.5 w-3.5" />
                    Cash
                  </button>
                  <button
                    type="button"
                    disabled={!selectedStudent || isCreating || migrationPending}
                    onClick={() => setPaymentMode("upi")}
                    aria-pressed={paymentMode === "upi"}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      paymentMode === "upi"
                        ? "border-navy-900 bg-navy-900 text-white"
                        : "border-slate-300/90 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <SmartphoneIcon className="h-3.5 w-3.5" />
                    UPI
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={descInputId}
                  className="block text-xs font-medium text-navy-900"
                >
                  Description
                </label>
                <input
                  id={descInputId}
                  type="text"
                  maxLength={250}
                  disabled={!selectedStudent || isCreating || migrationPending}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Remaining change from lunch bill"
                  className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300/90 bg-white px-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor={refInputId}
                  className="block text-xs font-medium text-navy-900"
                >
                  Reference Code{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id={refInputId}
                  type="text"
                  maxLength={80}
                  disabled={!selectedStudent || isCreating || migrationPending}
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value)}
                  placeholder="Counter bill or slip reference"
                  className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300/90 bg-white px-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 disabled:bg-slate-50"
                />
              </div>
            </div>

            {selectedStudent && !selectedStudent.wallet_id && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p>
                  This student profile does not have a wallet row yet. Contact
                  an administrator before recording change credits.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={
                !selectedStudent ||
                !selectedStudent.wallet_id ||
                isCreating ||
                migrationPending
              }
              className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-navy-900 px-5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-navy-800 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCreating
                ? "Recording pending change..."
                : "Create Pending Change Credit"}
            </button>
          </form>
        </section>
      </div>

      {/* Bottom workspace: Pending & completed transaction queue */}
      <section
        aria-label="Wallet transactions queue"
        className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-navy-900">
              Pending &amp; Recorded Transactions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Verify the received amount before approving a pending credit, or
              reject with a reason.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "pending", label: `Pending (${pendingCount})` },
                { key: "credited", label: "Credited" },
                { key: "refunded", label: "Refunded" },
                { key: "all", label: "All" },
              ] as { key: StatusFilter; label: string }[]
            ).map((tab) => {
              const isActive = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-navy-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-navy-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              disabled={isRefreshingTx || migrationPending}
              onClick={() => {
                refreshTransactions().catch((err) => {
                  setBanner({
                    kind: "error",
                    message: friendlyRpcError(
                      err as { code?: string; message?: string },
                      "Failed to refresh transactions."
                    ),
                  });
                });
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 transition-colors hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              {isRefreshingTx ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
              <HistoryIcon className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm font-semibold text-navy-900">
              No {statusFilter === "all" ? "" : `${statusFilter} `}transactions
              found
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              {statusFilter === "pending"
                ? "New pending change requests recorded at the counter will appear here for verification."
                : "Try selecting a different status filter."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredTransactions.map((tx) => {
              const isActionOpen = activeActionTxId === tx.transaction_id;
              const isBusy = busyTxId === tx.transaction_id;
              const canApproveBase =
                tx.status === "pending" &&
                tx.entry_type === "change_credit" &&
                tx.direction === "credit";
              const blockedBySelfApproval =
                canApproveBase && callerRole === "staff" && tx.created_by_self;
              const canApprove = canApproveBase && !blockedBySelfApproval;
              const canReject =
                (tx.status === "pending" &&
                  tx.entry_type === "change_credit" &&
                  tx.direction === "credit") ||
                (callerRole === "admin" &&
                  (tx.status === "pending" || tx.status === "credited"));
              // Server-side blind verification drives masking (amount_hidden / null amount).
              const shouldMaskAmount = tx.amount_hidden || tx.amount === null;

              return (
                <li key={tx.transaction_id} className="px-5 py-4 sm:px-6">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-navy-900">
                          {tx.student_name}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE_STYLES[tx.status]}`}
                        >
                          {TRANSACTION_STATUS_LABELS[tx.status]}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {ENTRY_TYPE_LABELS[tx.entry_type]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {tx.description}
                        {tx.reference_code ? ` · Ref: ${tx.reference_code}` : ""}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {tx.student_email} ·{" "}
                        {tx.payment_mode
                          ? PAYMENT_MODE_LABELS[tx.payment_mode]
                          : "—"}{" "}
                        · Recorded by {tx.staff_name} ·{" "}
                        {formatTransactionDate(tx.created_at)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2.5 md:justify-end">
                      {shouldMaskAmount || tx.amount === null ? (
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 whitespace-nowrap">
                          Hidden until verified
                        </span>
                      ) : (
                        <span className="font-mono text-base font-semibold text-navy-900 tabular-nums">
                          {tx.direction === "credit" ? "+" : "-"}
                          {formatINR(tx.amount)}
                        </span>
                      )}

                      {blockedBySelfApproval && (
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                          Awaiting peer / admin approval
                        </span>
                      )}

                      {canApprove && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openActionPanel(tx, "approve")}
                          className="inline-flex h-8 items-center justify-center rounded-lg bg-accent-600 px-3 text-xs font-medium text-white transition-colors hover:bg-accent-500 cursor-pointer disabled:opacity-50"
                        >
                          Verify &amp; Approve
                        </button>
                      )}

                      {canReject && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openActionPanel(tx, "reject")}
                          className="inline-flex h-8 items-center justify-center rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 cursor-pointer disabled:opacity-50"
                        >
                          {tx.status === "pending" ? "Reject" : "Refund"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline verification / rejection confirmation panel */}
                  {isActionOpen && activeActionType === "approve" && (
                    <div className="mt-4 rounded-xl border border-accent-100 bg-accent-50/50 p-4">
                      <p className="text-xs font-semibold text-navy-900">
                        Manually enter the exact received amount to approve{" "}
                        {tx.student_name}&apos;s credit
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        <input
                          type="number"
                          step="0.01"
                          value={verifyAmountInput}
                          onChange={(e) => setVerifyAmountInput(e.target.value)}
                          placeholder="Exact amount (₹)"
                          aria-label="Verified amount in rupees"
                          className="h-9 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-navy-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                        />
                        <input
                          type="text"
                          maxLength={500}
                          value={actionNote}
                          onChange={(e) => setActionNote(e.target.value)}
                          placeholder="Optional verification note"
                          aria-label="Approval note"
                          className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-navy-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmApprove(tx)}
                            className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-accent-600 px-3 text-xs font-medium text-white hover:bg-accent-500 cursor-pointer disabled:opacity-60"
                          >
                            {isBusy ? "Crediting..." : "Confirm Credit"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={closeActionPanel}
                            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {isActionOpen && activeActionType === "reject" && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-4">
                      <p className="text-xs font-semibold text-red-800">
                        Reason required to{" "}
                        {tx.status === "pending" ? "reject" : "refund"} this{" "}
                        {shouldMaskAmount || tx.amount === null
                          ? "pending"
                          : formatINR(tx.amount)}{" "}
                        transaction
                      </p>
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          maxLength={500}
                          value={actionNote}
                          onChange={(e) => setActionNote(e.target.value)}
                          placeholder="Enter reason (min 5 characters)..."
                          aria-label="Rejection or refund reason"
                          className="h-9 flex-1 rounded-lg border border-red-200 bg-white px-3 text-xs text-navy-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmReject(tx)}
                            className="inline-flex h-9 items-center justify-center rounded-lg bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 cursor-pointer disabled:opacity-60"
                          >
                            {isBusy
                              ? "Submitting..."
                              : tx.status === "pending"
                                ? "Confirm Reject"
                                : "Confirm Refund"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={closeActionPanel}
                            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
