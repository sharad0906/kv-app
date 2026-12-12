'use client';
import { useState } from 'react';
import { friendly } from '@/lib/messages';
import { Button, Card } from '@/components/ui';
import { useSelectorApps, useVerifySelector } from '@/lib/queries2';

const TABS = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
/** A10 Selector approvals: verify or reject applicants (grants the SELECTOR role) */
export default function Page() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('PENDING'); const q = useSelectorApps(tab); const verify = useVerifySelector(); const [err, setErr] = useState<string>();
  const go = async (userId: string, approve: boolean) => { setErr(undefined); try { await verify.mutateAsync({ userId, approve }); } catch (e) { setErr(friendly((e as { code?: string }).code)); } };
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold">A10 · Selector approvals</h1>
      <div role="tablist" aria-label="Selector status" className="flex gap-2">{TABS.map((x) => <button key={x} role="tab" aria-selected={x === tab} onClick={() => setTab(x)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${x === tab ? 'border-primary bg-primary text-white' : 'border-line bg-card'}`}>{x[0] + x.slice(1).toLowerCase()}</button>)}</div>
      {err ? <p role="alert" className="text-danger">{err}</p> : null}
      {q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? <p role="alert" className="text-danger">{friendly((q.error as { code?: string }).code)}</p> : !(q.data ?? []).length ? <p className="text-muted">Nobody here.</p> : (q.data ?? []).map((s) => (
        <Card key={s.userId} className="flex items-center justify-between gap-3"><div><div className="font-bold">{s.orgName}</div><div className="text-sm text-muted">{s.status} · applied {s.createdAt?.slice(0, 10)}</div></div>
          {s.status === 'PENDING' ? <div className="flex gap-2"><Button disabled={verify.isPending} onClick={() => void go(s.userId!, true)}>Approve</Button><Button variant="secondary" disabled={verify.isPending} onClick={() => void go(s.userId!, false)}>Reject</Button></div> : null}
        </Card>))}
    </div>
  );
}
