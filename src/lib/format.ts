const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** 248310 -> "248,310"; keeps up to 2 decimals only when there are some. */
export function money(value: number | null | undefined, opts: { decimals?: boolean } = {}): string {
  if (value == null || Number.isNaN(value)) return "–";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: opts.decimals ? 2 : 0,
    maximumFractionDigits: opts.decimals ? 2 : 0,
  });
}

/** "2026-11" -> "November 2026" (or "Nov 2026" when short). */
export function monthName(key: string, short = false): string {
  const [y, m] = key.split("-").map(Number);
  const name = MONTHS[m - 1] ?? key;
  return `${short ? name.slice(0, 3) : name} ${y}`;
}

/** "2026-11-05" -> "5 Nov". */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]?.slice(0, 3) ?? ""}`;
}

/** Percent change, rounded to one decimal; null when there is no base. */
export function pctChange(now: number, before: number | undefined): number | null {
  if (!before) return null;
  return Math.round(((now - before) / before) * 1000) / 10;
}

/** Human label for the categorizer stage that decided a row. */
export function sourceLabel(source: string | null, confidence: number | null): string {
  if (source === "rule") return "rule";
  if (source === "rag") return "similar";
  if (source === "user") return "you";
  if (source === "llm") return confidence != null ? `ai ${confidence.toFixed(2)}` : "ai";
  return "–";
}

/** "just now", "5 min ago", "3 h ago", "2 d ago", then a date. The backend sends UTC, sometimes without a zone. */
export function timeAgo(iso: string, now = Date.now()): string {
  const t = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`).getTime();
  const min = Math.floor((now - t) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h ago`;
  if (min < 7 * 24 * 60) return `${Math.floor(min / 1440)} d ago`;
  return new Date(t).toLocaleDateString();
}
