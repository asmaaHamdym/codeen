/** Display formatting shared by Profile and Search. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Whole-unit price without the "/mo" suffix: "£650". */
export function formatAmount(ad: { price_per_month: string; currency: string }): string {
  const amount = Math.round(Number(ad.price_per_month));
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: ad.currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount} ${ad.currency}`;
  }
}

/** "£650/mo" */
export function formatPrice(ad: { price_per_month: string; currency: string }): string {
  return `${formatAmount(ad)}/mo`;
}

/** "YYYY-MM-DD" -> "15 Dec" (no timezone shift: the API sends a plain date). */
export function formatDay(date: string | null | undefined): string | null {
  const m = date?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}`;
}
