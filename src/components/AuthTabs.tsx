import Link from "next/link";

export function AuthTabs({ active }: { active: "login" | "register" }) {
  const tab = (href: string, label: string, on: boolean) => (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={`flex h-11 flex-1 items-center justify-center rounded-[9px] text-sm ${
        on ? "bg-surface font-semibold text-primary shadow-[0_1px_2px_rgba(18,59,50,.10)]" : "font-medium text-muted hover:text-primary"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Account" className="flex gap-1 rounded-xl bg-line-3 p-1">
      {tab("/login", "Log in", active === "login")}
      {tab("/register", "Create account", active === "register")}
    </nav>
  );
}

/** Only follow `next` to a path on this site. */
export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}
