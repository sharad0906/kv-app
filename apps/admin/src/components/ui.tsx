import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

export function Button({ variant = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'accent' | 'secondary' }) {
  const v = { primary: 'bg-primary text-white', accent: 'bg-accent text-white', secondary: 'bg-card text-primary border border-line' }[variant];
  return <button {...p} className={`h-12 min-w-11 rounded-xl px-4 text-[15px] font-bold disabled:opacity-50 ${v} ${className}`} />;
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-hairline bg-card p-5 shadow-[0_3px_10px_rgba(15,23,42,0.05)] ${className}`}>{children}</div>;
}
export function Field({ label, error, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-muted">{label}</span>
      <input {...p} aria-invalid={!!error} className={`h-12 w-full rounded-md border bg-card px-3.5 text-sm font-semibold outline-none focus:border-primary ${error ? 'border-danger' : 'border-line'}`} />
      {error ? <span role="alert" className="mt-1 block text-xs text-danger">{error}</span> : null}
    </label>
  );
}

/* ---- D-100L language for the console (FE-111): same tokens as mobile @kv/ui, sized for desktop. ---- */

/** 'TABLE_TENNIS' -> 'Table tennis'. Never show a raw code (sport, status, kind) in the console. */
export const humanize = (code?: string | null) => { if (!code) return ''; const s = code.toLowerCase().replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };

/** Page title: screen code chip, heavy title, optional orange count badge and right-hand actions. Keeps the h1 text "A01 · Title". */
export function PageTitle({ children, count, right }: { children: ReactNode; count?: number; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <h1 className="text-[26px] font-extrabold tracking-tight">{children}</h1>
        {count ? <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-2 text-xs font-extrabold text-white" data-testid="count-badge">{count}</span> : null}
      </div>
      {right}
    </div>
  );
}

/** Section heading inside a card or page (18 px, heavy) with an optional count badge and action. */
export function SectionTitle({ children, count, right, as: H = 'h2' }: { children: ReactNode; count?: number; right?: ReactNode; as?: 'h2' | 'h3' }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <div className="flex items-center gap-2"><H className="text-[18px] font-extrabold">{children}</H>
        {count ? <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-extrabold text-white">{count}</span> : null}</div>
      {right}
    </div>
  );
}

export type Tone = 'blue' | 'green' | 'orange' | 'yellow' | 'red' | 'grey' | 'live';
const TONES: Record<Tone, string> = {
  blue: 'bg-primary-soft text-primary', green: 'bg-success-soft text-success', orange: 'bg-accent-soft text-accent', yellow: 'bg-warning-soft text-[#B45309]',
  red: 'bg-danger-soft text-danger', grey: 'bg-segment text-muted', live: 'bg-danger text-white',
};
const STATUS_TONE: Record<string, Tone> = {
  LIVE: 'live', ACTIVE: 'green', CONFIRMED: 'green', VERIFIED: 'green', APPROVED: 'green', PUBLISHED: 'green', ACCEPTED: 'green', PAID: 'green', COMPLETED: 'green', ACTIONED: 'green', REFUNDED: 'green',
  PENDING: 'yellow', SUBMITTED: 'yellow', REQUESTED: 'yellow', FLAGGED: 'yellow', RENEWAL_DUE: 'yellow', PENDING_PARTNER: 'yellow', PENDING_PARENT: 'yellow', ENTRIES_CLOSED: 'yellow', PROCESSING: 'yellow', DRAFT: 'blue',
  SCHEDULED: 'blue', ENTRIES_OPEN: 'blue', OPEN: 'blue', TRIAL: 'blue', INVITED: 'blue',
  DISPUTED: 'orange', LAPSED: 'orange', FAILED: 'red', REJECTED: 'red', SUSPENDED: 'red', DENIED: 'red', DECLINED: 'red',
  CANCELLED: 'grey', VOIDED: 'grey', WITHDRAWN: 'grey', HIDDEN: 'grey', DISMISSED: 'grey', CLOSED: 'grey', PAUSED: 'grey', EXPIRED: 'grey',
};
/** Soft rounded pill. `status` picks tone and a humanised label; LIVE gets a solid red pill with a dot. */
export function Pill({ status, label, tone, className = '' }: { status?: string | null; label?: ReactNode; tone?: Tone; className?: string }) {
  const tn = tone ?? STATUS_TONE[status ?? ''] ?? 'grey';
  return (
    <span className={`inline-flex items-center gap-1.5 self-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${TONES[tn]} ${className}`} data-status={status ?? undefined}>
      {tn === 'live' ? <span className="size-1.5 rounded-full bg-white" /> : null}{label ?? humanize(status)}
    </span>
  );
}

/** Chip-style tab / filter (selected = solid primary), as in the mobile Chip. */
export const chipClass = (on: boolean) => `inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? 'border-primary bg-primary text-white shadow-[0_3px_10px_rgba(23,71,209,0.25)]' : 'border-line bg-card text-ink hover:border-primary/40'}`;

/** Selectable list card (left column of master/detail pages). */
export const pickClass = (on: boolean) => `block min-h-11 w-full rounded-xl border p-3.5 text-left transition-colors ${on ? 'border-primary bg-primary-soft shadow-[0_0_0_1px_var(--color-primary)]' : 'border-hairline bg-card shadow-[0_3px_10px_rgba(15,23,42,0.05)] hover:border-primary/40'}`;

/** Table header and cell classes: uppercase letter-spaced muted header, hairline rows. */
export const th = 'py-2.5 pr-3 text-left text-[11px] font-bold uppercase tracking-[0.06em] text-muted';
export const td = 'py-2.5 pr-3 align-middle';
export const tr = 'border-t border-hairline';

const ICONS = {
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  rupee: 'M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10',
  wallet: 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4',
  undo: 'M3 7v6h6M21 17a9 9 0 0 0-15-6.7L3 13',
  percent: 'M19 5 5 19M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10',
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2',
  pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
} as const;
export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 18, className = '' }: { name: IconName; size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}><path d={ICONS[name]} /></svg>;
}
/** Soft rounded-square icon chip (blue for people, peach for money/actions, green for done). */
export function IconChip({ icon, tone = 'blue', size = 40 }: { icon: IconName; tone?: 'blue' | 'peach' | 'green'; size?: number }) {
  const c = tone === 'peach' ? 'bg-accent-soft text-accent' : tone === 'green' ? 'bg-success-soft text-success' : 'bg-primary-soft text-primary';
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-[14px] ${c}`} style={{ width: size, height: size }}><Icon name={icon} size={Math.round(size * 0.45)} /></span>;
}
/** KPI tile: icon chip, big value, label. */
export function StatTile({ icon, label, value, tone = 'blue', strong }: { icon: IconName; label: string; value: ReactNode; tone?: 'blue' | 'peach' | 'green'; strong?: boolean }) {
  return (
    <Card className="flex items-center gap-3">
      <IconChip icon={icon} tone={tone} />
      <div className="min-w-0"><div className="text-xs font-semibold text-muted">{label}</div><div className={`truncate text-xl font-extrabold ${strong ? 'text-primary' : 'text-ink'}`}>{value}</div></div>
    </Card>
  );
}

/** Navy hero band (mobile HeroCard) for a selected item's header. */
export function Hero({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-[#1B2A63] p-5 text-white ${className}`}>{children}</div>;
}

const MEDAL: [string, string][] = [['#D99A00', '#F7C948'], ['#8794AB', '#CDD3DD'], ['#A8622B', '#E8AA70']];
const LEAF = 'M0 0 C2 -2.6 6 -2.6 8 0 C6 2.6 2 2.6 0 0Z';
/** Rank badge: leafy laurel (gold / silver / bronze) for the top 3, a soft circle otherwise. Same drawing as mobile RankBadge. */
export function RankBadge({ rank }: { rank?: number | null }) {
  if (!rank) return null;
  if (rank > 3) return <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-xs font-extrabold" aria-label={`#${rank}`} data-testid="rank-badge">{rank}</span>;
  const tone = MEDAL[rank - 1]; const R = 14.5; const pt = (d: number) => { const r = (d * Math.PI) / 180; return [20 + R * Math.cos(r), 20 + R * Math.sin(r)]; };
  const leaves = [100, 122, 144, 166, 188, 210].flatMap((d, i) => { const [x, y] = pt(d); const tan = d + 90; return [{ x, y, rot: tan + (i % 2 === 0 ? -38 : 38) }, ...(i % 2 === 0 ? [] : [{ x, y, rot: tan - 38 }])]; });
  const [sx, sy] = pt(98); const [ex, ey] = pt(214);
  return (
    <span className="relative inline-flex h-10 w-11 items-center justify-center" aria-label={`#${rank}`} data-testid="rank-badge">
      <svg width={44} height={40} viewBox="-2 0 44 40" className="absolute inset-0" aria-hidden>
        <path d={`M${sx} ${sy} A${R} ${R} 0 0 1 ${ex} ${ey}`} stroke={tone[0]} strokeWidth={1.2} fill="none" />
        <path d={`M${40 - sx} ${sy} A${R} ${R} 0 0 0 ${40 - ex} ${ey}`} stroke={tone[0]} strokeWidth={1.2} fill="none" />
        {leaves.map((l, i) => <path key={`l${i}`} d={LEAF} fill={tone[0]} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`} />)}
        {leaves.map((l, i) => <path key={`r${i}`} d={LEAF} fill={tone[0]} transform={`translate(${40 - l.x} ${l.y}) rotate(${180 - l.rot})`} />)}
        <circle cx={20} cy={20} r={10} fill={tone[1]} />
      </svg>
      <span className="relative text-xs font-extrabold text-[#2A2A2A]">{rank}</span>
    </span>
  );
}

/** Recent form as W / L dots (green / red), newest last. */
export function FormDots({ form }: { form?: string[] }) {
  if (!form?.length) return <span className="text-muted">–</span>;
  return <span className="inline-flex gap-1" aria-label={`Form ${form.join(' ')}`}>{form.map((f, i) => <span key={i} className={`inline-flex size-5 items-center justify-center rounded-full text-[10px] font-extrabold text-white ${f === 'W' ? 'bg-success' : f === 'L' ? 'bg-danger' : 'bg-muted'}`}>{f}</span>)}</span>;
}
