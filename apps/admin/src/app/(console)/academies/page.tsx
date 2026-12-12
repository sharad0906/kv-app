'use client';
import { useState } from 'react';
import { friendly } from '@/lib/messages';
import { Button, Card, Field, PageTitle, Pill, SectionTitle, StatTile, humanize, type IconName } from '@/components/ui';
import { useAcademyBatches, useAcademyInvites, useAcademyStudents, useAcademyVenues, useAcademyEarnings, useInviteCoach, useMyAcademy, useRemoveAcademyCoach } from '@/lib/queries';
import { inr } from '@/lib/refunds';

const thisMonth = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 7);
type Row = { coachId?: string; netPaise?: number };
/** A07 Academy (US-ACAD-01): profile, invite coaches by phone, roster with remove, monthly earnings per coach */
export default function Page() {
  const a = useMyAcademy(); const [month, setMonth] = useState(thisMonth()); const earn = useAcademyEarnings(a.data?.id, month);
  const venues = useAcademyVenues(a.data?.id); const batches = useAcademyBatches(a.data?.id); const students = useAcademyStudents(a.data?.id); const invites = useAcademyInvites(a.data?.id);
  const invite = useInviteCoach(); const remove = useRemoveAcademyCoach(); const [phone, setPhone] = useState(''); const [msg, setMsg] = useState<string>(); const [err, setErr] = useState<string>(); const [ask, setAsk] = useState<string>();
  const go = async () => { setErr(undefined); setMsg(undefined); if (!/^[6-9]\d{9}$/.test(phone)) { setErr('Enter a valid 10-digit mobile number'); return; } try { await invite.mutateAsync({ academyId: a.data!.id!, phone }); setMsg('Invite sent'); setPhone(''); } catch (e) { setErr(friendly((e as { code?: string }).code)); } };
  if (a.isLoading) return <p>Loading…</p>;
  if (a.isError || !a.data) return <Card><PageTitle>A07 · Academy</PageTitle><p className="mt-2 text-muted">No academy is linked to this account.</p></Card>;
  const e = earn.data; const rows = (e?.coaches ?? []) as Row[]; const coaches = a.data.coaches ?? [];
  const tiles: [string, string, IconName, 'blue' | 'peach' | 'green'][] = [['Coaches', String(coaches.length), 'users', 'blue'], ['Gross', inr(e?.grossPaise), 'rupee', 'blue'], ['Fees + GST', inr((e?.commissionPaise ?? 0) + (e?.gstOnCommissionPaise ?? 0)), 'percent', 'peach'], ['Refunds', inr(e?.refundsPaise), 'undo', 'peach'], ['Net', inr(e?.netPaise), 'wallet', 'green']];
  return (
    <div className="space-y-4">
      <div><h1 className="text-[26px] font-extrabold tracking-tight" data-testid="academy-title">A07 · {a.data.name}</h1><p className="text-sm text-muted">{a.data.city?.name}{a.data.payoutToAcademy ? ' · payouts go to the academy' : ''}</p></div>
      <div className="grid grid-cols-5 gap-3">{tiles.map(([k, v, ic, tn]) => <StatTile key={k} icon={ic} tone={tn} label={k} value={v} strong={k === 'Net'} />)}</div>
      <Card className="space-y-2"><SectionTitle>Invite a coach</SectionTitle>
        <Field label="Mobile number" inputMode="numeric" maxLength={10} value={phone} onChange={(ev) => setPhone(ev.target.value.replace(/\D/g, ''))} />
        {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}{msg ? <p role="status" className="text-sm font-semibold text-success">{msg}</p> : null}
        <Button disabled={invite.isPending} onClick={() => void go()}>Send invite</Button></Card>
      <Card className="space-y-2"><div className="flex items-end justify-between"><SectionTitle count={coaches.length || undefined}>Coaches</SectionTitle><div className="w-40"><Field label="Month (YYYY-MM)" value={month} onChange={(ev) => setMonth(ev.target.value)} /></div></div>
        {!coaches.length ? <p className="text-muted">No coaches yet. Invite your first coach by phone.</p> : null}
        {coaches.map((c) => (
          <div key={c.id} className="flex items-center justify-between border-t border-hairline pt-2">
            <span className="flex items-center gap-3 font-semibold"><span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">{(c.displayName ?? '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>{c.displayName}</span>
            <span className="flex items-center gap-3"><span className="text-sm text-muted">Net {inr(rows.find((r) => r.coachId === c.id)?.netPaise)}</span>
              {ask === c.id ? <><Button variant="secondary" onClick={() => setAsk(undefined)}>Keep</Button><Button disabled={remove.isPending} onClick={() => remove.mutate({ academyId: a.data!.id!, coachId: c.id! }, { onSuccess: () => setAsk(undefined) })}>Confirm remove</Button></> : <Button variant="secondary" onClick={() => setAsk(c.id)}>Remove</Button>}</span>
          </div>))}
      </Card>
      <div className="grid grid-cols-2 gap-4" data-testid="academy-lists">
        <Card className="space-y-1"><SectionTitle count={venues.data?.length || undefined}>Centres</SectionTitle>{(venues.data ?? []).map((x) => <div key={x.id} className="flex items-center justify-between gap-2 border-t border-hairline py-1.5 text-sm"><b>{x.name}</b> <span className="text-muted">{x.address}</span></div>)}{venues.data?.length ? null : <p className="text-sm text-muted">None yet.</p>}</Card>
        <Card className="space-y-1"><SectionTitle count={batches.data?.items?.length || undefined}>Batches</SectionTitle>{(batches.data?.items ?? []).map((x) => <div key={x.id} className="flex items-center justify-between gap-2 border-t border-hairline py-1.5 text-sm"><b>{x.title}</b> <span className="text-muted">{humanize(x.sportCode)} · {inr(x.feePaise)}</span></div>)}{batches.data?.items?.length ? null : <p className="text-sm text-muted">None yet.</p>}</Card>
        <Card className="space-y-1"><SectionTitle count={students.data?.items?.length || undefined}>Students</SectionTitle>{(students.data?.items ?? []).map((x) => <div key={x.enrolmentId} className="flex items-center justify-between gap-2 border-t border-hairline py-1.5 text-sm"><b>{x.batchTitle}</b> <span className="text-muted">{x.coachName}</span> <Pill status={x.enrolmentStatus} /></div>)}{students.data?.items?.length ? null : <p className="text-sm text-muted">None yet.</p>}</Card>
        <Card className="space-y-1"><SectionTitle count={invites.data?.length || undefined}>Pending invites</SectionTitle>{(invites.data ?? []).map((x) => <div key={x.id} className="flex items-center justify-between gap-2 border-t border-hairline py-1.5 text-sm"><b>{x.phone}</b> <Pill status={x.status} /></div>)}{invites.data?.length ? null : <p className="text-sm text-muted">None pending.</p>}</Card>
      </div>
    </div>
  );
}
