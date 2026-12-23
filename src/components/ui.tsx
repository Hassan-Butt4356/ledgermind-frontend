import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover disabled:bg-primary/50",
  secondary: "border border-line-2 bg-surface text-primary hover:bg-subtle disabled:text-muted",
  ghost: "text-green-text hover:bg-subtle disabled:text-muted",
  danger: "border border-[#f3c7c2] bg-surface text-high hover:bg-high-bg",
};

export function buttonClass(variant: Variant = "primary", size: "md" | "sm" = "md"): string {
  const height = size === "md" ? "h-11 px-5 text-sm" : "h-9 px-3 text-[13px]";
  return `inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors disabled:cursor-not-allowed ${height} ${BUTTON[variant]}`;
}

export function Button({ variant = "primary", size = "md", className = "", ...props }:
  ComponentProps<"button"> & { variant?: Variant; size?: "md" | "sm" }) {
  return <button className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "primary", size = "md", className = "", ...props }:
  ComponentProps<typeof Link> & { variant?: Variant; size?: "md" | "sm" }) {
  return <Link className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`min-w-0 rounded-card border border-line bg-surface p-6 ${className}`} {...props} />;
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">{children}</span>;
}

export const inputClass =
  "h-11 w-full rounded-control border border-line-2 bg-surface px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none";

export function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-[13px] font-medium text-ink-2">
      {label}
      {children}
      {hint ? <span className="text-xs font-normal text-muted">{hint}</span> : null}
    </label>
  );
}

type Tone = "green" | "review" | "high" | "medium" | "low" | "neutral" | "ai";
const CHIP: Record<Tone, string> = {
  green: "bg-accent-soft text-green-deep",
  review: "bg-review-bg text-review font-semibold",
  high: "bg-high-bg text-high font-semibold",
  medium: "bg-medium-bg text-medium font-semibold",
  low: "bg-low-bg text-low font-semibold",
  neutral: "bg-subtle text-ink-2",
  ai: "border border-[#c3d7ce] bg-[#e7f0ec] text-primary font-semibold",
};

export function Chip({ tone = "neutral", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex h-6.5 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs whitespace-nowrap ${CHIP[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "info" | "success" | "warning"; children: ReactNode }) {
  const style = {
    error: "border-[#f3c7c2] bg-high-bg text-high",
    warning: "border-[#f0c99a] bg-medium-bg text-medium",
    info: "border-line bg-subtle text-ink-2",
    success: "border-[#b5e3cc] bg-accent-soft text-green-deep",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-control border px-3.5 py-3 text-[13px] leading-relaxed ${style}`}>
      {children}
    </div>
  );
}

export function Spinner({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-sm text-muted" role="status">
      <Spinner /> {label}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-primary">{title}</h1>
        {subtitle ? <p className="text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </header>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line-2 bg-surface p-8">
      <h2 className="text-base font-semibold text-primary">{title}</h2>
      {children}
    </div>
  );
}

/** Icons are inline stroke SVGs so they take the text colour. */
export const Icon = {
  dashboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
  ),
  list: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" /></svg>
  ),
  upload: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M5 20h14" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  sparkle: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" strokeLinejoin="round" /></svg>
  ),
  check: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  settings: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" strokeLinecap="round" /></svg>
  ),
  gauge: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 18a8 8 0 1116 0" strokeLinecap="round" /><path d="M12 18l4-6" strokeLinecap="round" /></svg>
  ),
  chat: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" strokeLinejoin="round" /><path d="M8 10h8" strokeLinecap="round" /></svg>
  ),
  bell: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 16V11a6 6 0 1112 0v5l2 2H4z" strokeLinejoin="round" /><path d="M10 21h4" strokeLinecap="round" /></svg>
  ),
  tick: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  warn: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L1 21h22z" /></svg>
  ),
  dot: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="9" /></svg>
  ),
  ring: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><circle cx="12" cy="12" r="8" /></svg>
  ),
  logo: (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="8" stroke="#16A36A" strokeWidth="2" /><path d="M10 9v14h12" stroke="#16A36A" strokeWidth="2" strokeLinecap="round" /><path d="M15 18l3-4 3 2 3-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
};

export function SeverityChip({ severity }: { severity: string }) {
  if (severity === "high") return <Chip tone="high">{Icon.warn}High</Chip>;
  if (severity === "medium") return <Chip tone="medium">{Icon.dot}Medium</Chip>;
  return <Chip tone="low">{Icon.ring}Low</Chip>;
}
