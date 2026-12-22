import {
  GraduationCapIcon,
  SlidersIcon,
  StoreIcon,
} from "@/components/Icons";
import type { LoginRole } from "./roleConfig";

export function RoleIcon({
  role,
  className = "h-5 w-5",
}: {
  role: LoginRole;
  className?: string;
}) {
  switch (role) {
    case "student":
      return <GraduationCapIcon className={className} />;
    case "staff":
      return <StoreIcon className={className} />;
    case "admin":
      return <SlidersIcon className={className} />;
  }
}
