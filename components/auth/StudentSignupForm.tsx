"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { CheckIcon } from "@/components/Icons";
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
} from "./AuthIcons";

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function mapSignupError(error: { code?: string; message?: string }): string {
  switch (error.code) {
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Please sign in instead.";
    case "weak_password":
      return "Your password is too weak. Use at least 8 characters with a mix of letters and numbers.";
    case "invalid_email":
    case "validation_failed":
      return "Please enter a valid email address and password.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
    case "too_many_requests":
      return "Too many signup attempts. Please wait a moment and try again.";
    default:
      return "Unable to create your account right now. Please try again.";
  }
}

function SpinnerIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`${className} animate-spin`}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeOpacity="0.25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

type SignupOutcome =
  | { kind: "verify_email"; email: string }
  | { kind: "created_no_confirmation"; email: string }
  | null;

export function StudentSignupForm() {
  const fullNameId = useId();
  const fullNameErrorId = useId();
  const emailId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();
  const confirmPasswordId = useId();
  const confirmPasswordErrorId = useId();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<SignupOutcome>(null);

  function validate(): FormErrors {
    const nextErrors: FormErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.fullName = "Please enter your full name.";
    } else if (trimmedName.length < 2) {
      nextErrors.fullName = "Full name must be at least 2 characters.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Please enter a password.";
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    setErrors(validationErrors);
    setFormError(null);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const trimmedEmail = email.trim();
      const trimmedFullName = fullName.trim();

      // Only pass full_name in user metadata. The existing DB trigger creates
      // the student row in public.profiles automatically; do not insert manually
      // and never pass a role from the client.
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedFullName,
          },
          emailRedirectTo: `${window.location.origin}/login/student`,
        },
      });

      if (error) {
        if (process.env.NODE_ENV === "development") {
          console.error("[StudentSignup] Supabase signUp error:", {
            code: error.code,
            status: error.status,
            message: error.message,
          });
        }
        setFormError(mapSignupError(error));
        return;
      }

      // When email confirmation is enabled and the address already exists,
      // Supabase returns a user with an empty identities array instead of an error.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setFormError(
          "An account with this email may already exist. Please sign in or check your inbox."
        );
        return;
      }

      // Clear sensitive password inputs immediately.
      setPassword("");
      setConfirmPassword("");

      if (data.session) {
        // Ensure no auto-logged-in state is treated as verified prematurely;
        // guide the user through the standard Student Sign In flow.
        await supabase.auth.signOut();
        setOutcome({ kind: "created_no_confirmation", email: trimmedEmail });
      } else {
        setOutcome({ kind: "verify_email", email: trimmedEmail });
      }
    } catch (err) {
      if (process.env.NODE_ENV === "development") {
        console.error(
          "[StudentSignup] Failed before/during signup request:",
          err instanceof Error
            ? { name: err.name, message: err.message }
            : "Unknown error"
        );
      }
      setFormError(
        "Unable to connect to the authentication service. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (outcome) {
    const isVerifyEmail = outcome.kind === "verify_email";

    return (
      <div
        role="status"
        className="rounded-xl border border-accent-100 bg-accent-50/70 p-6 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-accent-100 bg-white text-accent-600 shadow-xs">
          <CheckIcon className="h-5.5 w-5.5" />
        </div>

        <h2 className="mt-4 text-lg font-semibold tracking-tight text-navy-900">
          {isVerifyEmail ? "Check your email to verify" : "Account created"}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isVerifyEmail ? (
            <>
              We sent a verification link to{" "}
              <span className="font-medium break-all text-navy-900">
                {outcome.email}
              </span>
              . Please confirm your email address before signing in to your
              student dashboard.
            </>
          ) : (
            <>
              Your student account for{" "}
              <span className="font-medium break-all text-navy-900">
                {outcome.email}
              </span>{" "}
              has been registered. Please proceed to the Student Login page to
              sign in.
            </>
          )}
        </p>

        <Link
          href="/login/student"
          className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg bg-navy-900 px-4 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-navy-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
        >
          Go to Student Login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/80 p-3.5 text-xs leading-relaxed text-red-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p>{formError}</p>
        </div>
      )}

      <div>
        <label
          htmlFor={fullNameId}
          className="block text-sm font-medium text-navy-900"
        >
          Full Name
        </label>
        <input
          id={fullNameId}
          name="fullName"
          type="text"
          autoComplete="name"
          disabled={isSubmitting}
          value={fullName}
          onChange={(event) => {
            setFullName(event.target.value);
            if (errors.fullName) {
              setErrors((prev) => ({ ...prev, fullName: undefined }));
            }
            if (formError) setFormError(null);
          }}
          placeholder="Enter your full name"
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? fullNameErrorId : undefined}
          className={`mt-1.5 block h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 shadow-xs transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
            errors.fullName
              ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
              : "border-slate-300/90 hover:border-slate-400 focus:border-accent-500 focus:ring-accent-500/20"
          }`}
        />
        {errors.fullName && (
          <p
            id={fullNameErrorId}
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
          >
            <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.fullName}</span>
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={emailId}
          className="block text-sm font-medium text-navy-900"
        >
          College Email
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          disabled={isSubmitting}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errors.email) {
              setErrors((prev) => ({ ...prev, email: undefined }));
            }
            if (formError) setFormError(null);
          }}
          placeholder="student@college.edu"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? emailErrorId : undefined}
          className={`mt-1.5 block h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 shadow-xs transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
            errors.email
              ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
              : "border-slate-300/90 hover:border-slate-400 focus:border-accent-500 focus:ring-accent-500/20"
          }`}
        />
        {errors.email && (
          <p
            id={emailErrorId}
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
          >
            <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.email}</span>
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={passwordId}
          className="block text-sm font-medium text-navy-900"
        >
          Password
        </label>
        <div className="relative mt-1.5">
          <input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            disabled={isSubmitting}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
              if (formError) setFormError(null);
            }}
            placeholder="Minimum 8 characters"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? passwordErrorId : undefined}
            className={`block h-11 w-full rounded-lg border bg-white pr-11 pl-3.5 text-sm text-navy-900 placeholder:text-slate-400 shadow-xs transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              errors.password
                ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                : "border-slate-300/90 hover:border-slate-400 focus:border-accent-500 focus:ring-accent-500/20"
            }`}
          />
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 transition-colors hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOffIcon className="h-4.5 w-4.5" />
            ) : (
              <EyeIcon className="h-4.5 w-4.5" />
            )}
          </button>
        </div>
        {errors.password && (
          <p
            id={passwordErrorId}
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
          >
            <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.password}</span>
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={confirmPasswordId}
          className="block text-sm font-medium text-navy-900"
        >
          Confirm Password
        </label>
        <div className="relative mt-1.5">
          <input
            id={confirmPasswordId}
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            disabled={isSubmitting}
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (errors.confirmPassword) {
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }
              if (formError) setFormError(null);
            }}
            placeholder="Re-enter your password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword ? confirmPasswordErrorId : undefined
            }
            className={`block h-11 w-full rounded-lg border bg-white pr-11 pl-3.5 text-sm text-navy-900 placeholder:text-slate-400 shadow-xs transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              errors.confirmPassword
                ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                : "border-slate-300/90 hover:border-slate-400 focus:border-accent-500 focus:ring-accent-500/20"
            }`}
          />
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setShowConfirmPassword((visible) => !visible)}
            aria-label={
              showConfirmPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
            aria-pressed={showConfirmPassword}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 transition-colors hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {showConfirmPassword ? (
              <EyeOffIcon className="h-4.5 w-4.5" />
            ) : (
              <EyeIcon className="h-4.5 w-4.5" />
            )}
          </button>
        </div>
        {errors.confirmPassword && (
          <p
            id={confirmPasswordErrorId}
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
          >
            <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.confirmPassword}</span>
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-5 text-sm font-medium text-white shadow-xs transition-all duration-150 hover:bg-navy-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-75"
      >
        {isSubmitting ? (
          <>
            <SpinnerIcon className="h-4 w-4 text-accent-400" />
            <span>Creating account...</span>
          </>
        ) : (
          <>
            <LockIcon className="h-4 w-4 text-accent-400" />
            <span>Create Student Account</span>
          </>
        )}
      </button>

      <p className="text-center text-xs leading-relaxed text-slate-500">
        Your account will be created with the Student role. Email verification
        is required before signing in.
      </p>
    </form>
  );
}
