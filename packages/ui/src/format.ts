/** Paise -> "₹1,42,500" (Indian digit grouping). Fractions shown only when non-zero. */
export function formatINR(paise: number): string {
  const neg = paise < 0; const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100); const p = abs % 100;
  const s = String(rupees);
  const last3 = s.slice(-3); const rest = s.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3;
  return `${neg ? '-' : ''}₹${grouped}${p ? '.' + String(p).padStart(2, '0') : ''}`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function ist(iso: string | Date) { return new Date((typeof iso === 'string' ? new Date(iso) : iso).getTime() + 330 * 60_000); }
/** ISO UTC -> "Wed, 2 Dec · 6:00 PM" in IST regardless of device zone */
export function formatIST(iso: string | Date): string {
  const d = ist(iso); const h = d.getUTCHours(); const m = d.getUTCMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
}
