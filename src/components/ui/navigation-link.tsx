import Link from "next/link";
import type { ComponentProps } from "react";
import { resellerPortal } from "@/config/reseller";

export function NavigationLink({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  if (
    href === resellerPortal.access ||
    href === resellerPortal.signup ||
    href === resellerPortal.login ||
    href === resellerPortal.teamLogin
  ) {
    // Portal entry should follow the same browser navigation as opening its URL directly.
    return <a href={href} {...props} />;
  }

  return <Link href={href} {...props} />;
}
