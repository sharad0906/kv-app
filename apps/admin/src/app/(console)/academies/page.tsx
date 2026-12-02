'use client';
import { useState } from 'react';
import { friendly } from '@/lib/messages';
import { Button, Card, Field } from '@/components/ui';
import { useAcademyEarnings, useInviteCoach, useMyAcademy, useRemoveAcademyCoach } from '@/lib/queries';
import { inr } from '@/lib/refunds';

const thisMonth = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 7);
/** A07 Academy (US-ACAD-01): profile, invite coaches by phone, roster, earnings */
export default function Page() {
  const a = useMyAcademy(); const [month, setMonth] = useState(thisMonth()); const earn = useAcademyEarnings(a.data?.id, month);
  const invite = useInviteCoach(); const remove = useRemoveAcademyCoach(); const [phone, setPhone] = useState(''); const [msg, setMsg] = useState<string>(); const [err, setErr] = useState<string>();
  const go = async () => { setErr(undefined); setMsg(undefined); if (!/^[6-9]\d{9}$/.test(phone)) { setErr('Enter a valid 10-digit mobile number'); return; } try { await invite.mutateAsync({ academyId: a.data!.id!, phone: `+91${phone}` }); setMsg('Invite sent'); setPhone(''); } catch (e) { setErr(friendly((e as { code?: string }).code)); } };
  if (a.isLoading) return <p>Loading…</p>;
  if (a.isError || !a.data) return <Card><h1 className="text-[22px] font-extrabold">A07 · Academy</h1><p className="mt-2 text-muted">No academy is linked to this account.</p></Card>;
  const e = earn.data;
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold">A07 · {a.data.name}</h1>
      <Card className="space-y-2"><h2 className="font-bold">Invite a coach</h2>
        <Field label="Mobile number" inputMode="numeric" maxLength={10} value={phone} onChange={(ev) => setPhone(ev.target.value.replace(/\D/g, ''))} />
        {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}{msg ? <p role="status" className="text-sm font-semibold text-success">{msg}</p> : null}
        <Button disabled={invite.isPending} onClick={() => void go()}>Send invite</Button></Card>
      <Card className="space-y-2"><h2 className="font-bold">Coaches ({a.data.coaches?.length ?? 0})</h2>
        {(a.data.coaches ?? []).map((c) => <div key={c.id} className="flex items-center justify-between border-t border-border pt-2"><span className="font-semibold">{c.displayName}</span><Button variant="secondary" disabled={remove.isPending} onClick={() => remove.mutate({ academyId: a.data!.id!, coachId: c.id! })}>Remove</Button></div>)}</Card>
      <Card className="space-y-2"><h2 className="font-bold">Earnings</h2>
        <Field label="Month (YYYY-MM)" value={month} onChange={(ev) => setMonth(ev.target.value)} />
        {earn.isLoading ? <p>Loading…</p> : e ? <dl className="grid grid-cols-5 gap-2 text-sm">{([['Gross', e.grossPaise], ['Commission', e.commissionPaise], ['GST', e.gstOnCommissionPaise], ['Refunds', e.refundsPaise], ['Net', e.netPaise]] as const).map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="font-bold">{inr(v)}</dd></div>)}</dl> : null}</Card>
    </div>
  );
}
