const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Deterministic IST (UTC+05:30) timestamp formatter identical between Node SSR and all browsers (prevents React #418 hydration mismatches).
 */
export function formatClinicTimestamp(iso: string | null | undefined): string {
  if (!iso) return "Not recorded";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "Not recorded";

  const ist = new Date(ms + 330 * 60_000);
  const day = ist.getUTCDate();
  const mon = MONTHS[ist.getUTCMonth()];
  const year = ist.getUTCFullYear();
  const rawHour = ist.getUTCHours();
  const period = rawHour >= 12 ? "PM" : "AM";
  const hour12 = rawHour % 12 || 12;
  const min = String(ist.getUTCMinutes()).padStart(2, "0");
  return `${day} ${mon} ${year}, ${hour12}:${min} ${period} IST`;
}
