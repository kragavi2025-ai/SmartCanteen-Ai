"use client";

import { Suspense, useId, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ROLES_BY_ID, type LoginRole } from "./roleConfig";
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  LockIcon,
} from "./AuthIcons";

interface FormErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mapSupabaseAuthError(error: { code?: string; message?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Invalid email or password. Please check your credentials and try again.";
    case "email_not_confirmed":
      return "Please confirm your email address before signing in.";
    case "over_request_rate_limit":
    case "too_many_requests":
      return "Too many sign-in attempts. Please wait a moment and try again.";
    default:
      return "Unable to sign in right now. Please check your credentials and try again.";
  }
}

function StudentRedirectNotice() {
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");

  let message: string | null = null;
  if (errorParam === "forbidden") {
    message =
      "Access to the student dashboard is restricted to Student accounts only.";
  } else if (errorParam === "profile") {
    message =
      "Your account profile could not be verified. Please contact the administrator.";
  }

  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/80 p-3.5 text-xs leading-relaxed text-red-700"
    >
      <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      <p>{message}</p>
    </div>
  );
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

export function RoleLoginForm({ role }: { role: LoginRole }) {
  const router = useRouter();
  const roleConfig = ROLES_BY_ID[role];
  const emailId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authNoticeVisible, setAuthNoticeVisible] = useState(false);

  const isStudentAuth = role === "student";
  const isStaffAuth = role === "staff";
  const isAuthEnabled = isStudentAuth || isStaffAuth;

  function validate(nextEmail: string, nextPassword: string): FormErrors {
    const nextErrors: FormErrors = {};
    const trimmedEmail = nextEmail.trim();

    if (!trimmedEmail) {
      nextErrors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!nextPassword.trim()) {
      nextErrors.password = "Please enter your password.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate(email, password);
    setErrors(validationErrors);
    setAuthError(null);

    if (Object.keys(validationErrors).length > 0) {
      setAuthNoticeVisible(false);
      return;
    }

    // Admin authentication is intentionally not implemented yet.
    if (!isAuthEnabled) {
      setAuthNoticeVisible(true);
      return;
    }

    setIsSubmitting(true);
    setAuthNoticeVisible(false);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setAuthError(mapSupabaseAuthError(error ?? {}));
        return;
      }

      // Verify account role against the profiles table (never trust user_metadata).
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut();
        setAuthError(
          isStaffAuth
            ? "Your staff profile could not be verified. Please contact the administrator."
            : "Your student profile could not be verified. Please contact the administrator."
        );
        return;
      }

      if (!profile) {
        await supabase.auth.signOut();
        setAuthError(
          "No account profile was found for this user. Please contact the administrator."
        );
        return;
      }

      if (isStudentAuth && profile.role !== "student") {
        await supabase.auth.signOut();
        setAuthError(
          "This portal is restricted to Student accounts. Please sign in through the login page for your role."
        );
        return;
      }

      if (isStaffAuth && profile.role !== "staff" && profile.role !== "admin") {
        await supabase.auth.signOut();
        setAuthError(
          "This portal is restricted to Canteen Staff accounts. Please sign in through the login page for your role."
        );
        return;
      }

      // Clear password from component state before navigating.
      setPassword("");
      router.replace(isStaffAuth ? "/staff/wallet" : "/student/dashboard");
      router.refresh();
    } catch {
      setAuthError(
        "Unable to connect to the authentication service. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {!authError && (
        <Suspense fallback={null}>
          <StudentRedirectNotice />
        </Suspense>
      )}

      {authError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/80 p-3.5 text-xs leading-relaxed text-red-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p>{authError}</p>
        </div>
      )}

      <div>
        <label
          htmlFor={emailId}
          className="block text-sm font-medium text-navy-900"
        >
          {roleConfig.emailLabel}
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
            if (authError) {
              setAuthError(null);
            }
            if (authNoticeVisible) {
              setAuthNoticeVisible(false);
            }
          }}
          placeholder={roleConfig.emailPlaceholder}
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
            autoComplete="current-password"
            disabled={isSubmitting}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
              if (authError) {
                setAuthError(null);
              }
              if (authNoticeVisible) {
                setAuthNoticeVisible(false);
              }
            }}
            placeholder={roleConfig.passwordPlaceholder}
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

      {!isAuthEnabled && authNoticeVisible && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700"
        >
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" />
          <p>
            <span className="font-semibold text-navy-900">
              Authentication is not connected yet.
            </span>{" "}
            Your fields passed UI validation, and no credentials were sent or
            stored.
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-5 text-sm font-medium text-white shadow-xs transition-all duration-150 hover:bg-navy-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-75"
      >
        {isSubmitting ? (
          <>
            <SpinnerIcon className="h-4 w-4 text-accent-400" />
            <span>Signing in...</span>
          </>
        ) : (
          <>
            <LockIcon className="h-4 w-4 text-accent-400" />
            <span>{roleConfig.submitLabel}</span>
          </>
        )}
      </button>

      {isAuthEnabled ? (
        <p className="text-center text-xs leading-relaxed text-slate-500">
          {isStaffAuth
            ? "Secured with Supabase Auth. Only verified Canteen Staff or Admin accounts may access this portal."
            : "Secured with Supabase Auth. Only verified Student accounts may access this portal."}
        </p>
      ) : (
        <p className="text-center text-xs leading-relaxed text-slate-500">
          Frontend preview only — sign-in authentication will be enabled in a
          future update.
        </p>
      )}
    </form>
  );
}
