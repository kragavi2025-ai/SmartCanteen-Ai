export type LoginRole = "student" | "staff" | "admin";

export interface RoleDefinition {
  id: LoginRole;
  title: string;
  eyebrow: string;
  href: `/login/${LoginRole}`;
  cardDescription: string;
  cardButtonLabel: string;
  loginHeading: string;
  loginSubtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordPlaceholder: string;
  submitLabel: string;
  panelTitle: string;
  panelDescription: string;
  panelPoints: string[];
}

export const ROLE_LIST: RoleDefinition[] = [
  {
    id: "student",
    title: "Student",
    eyebrow: "Balance Owner",
    href: "/login/student",
    cardDescription:
      "Access your protected wallet balance, review meal payment history, and raise balance discrepancies.",
    cardButtonLabel: "Student Login",
    loginHeading: "Student Sign In",
    loginSubtitle:
      "Sign in with your college email to access your SmartCanteen AI balance workspace.",
    emailLabel: "College Email",
    emailPlaceholder: "student@college.edu",
    passwordPlaceholder: "Enter your password",
    submitLabel: "Sign In as Student",
    panelTitle: "Every rupee of your canteen change, accounted for.",
    panelDescription:
      "View remaining change credits from cash and UPI payments in one transparent student workspace.",
    panelPoints: [
      "Track protected balance credits after counter payments",
      "Inspect a clear history of payments and redemptions",
      "Submit disputes directly if a balance looks incorrect",
    ],
  },
  {
    id: "staff",
    title: "Canteen Staff",
    eyebrow: "Counter Operations",
    href: "/login/staff",
    cardDescription:
      "Record cash and UPI bills quickly and credit unreturned change directly to student balances.",
    cardButtonLabel: "Staff Login",
    loginHeading: "Canteen Staff Sign In",
    loginSubtitle:
      "Sign in with your assigned staff email to open the counter operations portal.",
    emailLabel: "Staff Email",
    emailPlaceholder: "staff@college.edu",
    passwordPlaceholder: "Enter your password",
    submitLabel: "Sign In as Staff",
    panelTitle: "Faster counter billing with zero loose-change confusion.",
    panelDescription:
      "Keep busy break-hour payments accurate across both cash and UPI with clear digital change records.",
    panelPoints: [
      "Log cash and UPI counter orders consistently",
      "Credit remaining change to a student wallet cleanly",
      "Maintain daily records aligned with student views",
    ],
  },
  {
    id: "admin",
    title: "Admin",
    eyebrow: "Campus Oversight",
    href: "/login/admin",
    cardDescription:
      "Oversee campus canteen payment records, resolve balance complaints, and manage staff accountability.",
    cardButtonLabel: "Admin Login",
    loginHeading: "Admin Sign In",
    loginSubtitle:
      "Sign in with your administrator email to access the campus oversight console.",
    emailLabel: "Admin Email",
    emailPlaceholder: "admin@college.edu",
    passwordPlaceholder: "Enter your password",
    submitLabel: "Sign In as Admin",
    panelTitle: "Centralized transparency across every canteen counter.",
    panelDescription:
      "Monitor payment integrity, review escalated complaints, and maintain clear accountability across roles.",
    panelPoints: [
      "Oversee campus-wide cash and UPI payment records",
      "Track and resolve student balance complaints fairly",
      "Maintain structured access across staff and counters",
    ],
  },
];

export const ROLES_BY_ID: Record<LoginRole, RoleDefinition> = {
  student: ROLE_LIST[0],
  staff: ROLE_LIST[1],
  admin: ROLE_LIST[2],
};
