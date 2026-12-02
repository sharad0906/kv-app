'use client';
import { useState } from 'react';
import type { Schemas } from '@kv/api-client';
import { friendly, t } from '@/lib/messages';
import { Button, Card, Field } from '@/components/ui';
import { useRefundDecision, useRefunds } from '@/lib/queries';
import { REFUND_TABS, buildDecision, inr, isOpen } from '@/lib/refunds';

type Refund = Schemas['Refund'];

function Detail({ r, onDone }: { r: Refund; onDone: () => void }) {
  const decide = useRefundDecision(); const [amount, setAmount] = useState(''); const [note, setNote] = useState(''); const [err, setErr] = useState<string>();
  const go = async (approve: boolean) => {
    const d = buildDecision({ approve, amountRupees: amount, note, computedPaise: r.computedPaise ?? 0, paymentPaise: r.paymentAmountPaise ?? Number.MAX_SAFE_INTEGER });
    if (!d.body) { setErr(d.error); return; }
    setErr(undefined);
    try { await decide.mutateAsync({ refundId: r.id!, ...d.body }); onDone(); } catch (e) { setErr(friendly((e as { code?: string }).code)); }
  };
  return (
    <Card className="space-y-3">
      <div><h2 className="text-lg font-extrabold">{r.playerName} · {r.batchTitle}</h2><p className="text-sm text-muted">Status {r.status} · requested {r.createdAt?.slice(0, 10)}</p></div>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div><dt className="text-muted">Paid</dt><dd className="font-bold">{inr(r.paymentAmountPaise)}</dd></div>
        <div><dt className="text-muted">Computed</dt><dd className="font-bold">{inr(r.computedPaise)}</dd></div>
        <div><dt className="text-muted">Approved</dt><dd className="font-bold">{r.approvedPaise != null ? inr(r.approvedPaise) : '—'}</dd></div>
      </dl>
      {r.reason ? <p className="text-sm"><span className="text-muted">Reason: </span>{r.reason}</p> : null}
      {r.decisionNote ? <p className="text-sm"><span className="text-muted">Decision note: </span>{r.decisionNote}</p> : null}
      {isOpen(r.status) ? (
        <div className="space-y-3">
          <Field label={`Refund amount (₹), default ${inr(r.computedPaise)}`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Field label="Note (required to deny)" value={note} onChange={(e) => setNote(e.target.value)} />
          {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}
          <div className="flex gap-2"><Button disabled={decide.isPending} onClick={() => void go(true)}>Approve & refund</Button><Button variant="secondary" disabled={decide.isPending} onClick={() => void go(false)}>Deny</Button></div>
        </div>
      ) : null}
    </Card>
  );
}

/** A03 Refunds & disputes (US-ADMIN-03) */
export default function Page() {
  const [tab, setTab] = useState(REFUND_TABS[0]); const [sel, setSel] = useState<string>();
  const q = useRefunds(tab.status); const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []); const cur = items.find((x) => x.id === sel);
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold">A03 · {t.nav.refunds}</h1>
      <div role="tablist" aria-label="Refund status" className="flex gap-2">
        {REFUND_TABS.map((x) => <button key={x.key} role="tab" aria-selected={x.key === tab.key} onClick={() => { setTab(x); setSel(undefined); }} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${x.key === tab.key ? 'border-primary bg-primary text-white' : 'border-line bg-card'}`}>{x.label}</button>)}
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-2">
          {q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? <p role="alert" className="text-danger">{friendly((q.error as { code?: string }).code)} <button className="underline" onClick={() => void q.refetch()}>Retry</button></p> : !items.length ? <Card><p className="text-muted">Nothing here.</p></Card> : items.map((r) => (
            <button key={r.id} onClick={() => setSel(r.id)} aria-label={`Refund ${r.playerName} ${r.batchTitle}`} className={`block min-h-11 w-full rounded-md border p-3 text-left ${r.id === sel ? 'border-primary bg-primary-soft' : 'border-line bg-card'}`}>
              <div className="flex justify-between"><span className="font-bold">{r.playerName} · {r.batchTitle}</span><span className="font-extrabold">{inr(r.computedPaise)}</span></div>
              <div className="text-sm text-muted">of {inr(r.paymentAmountPaise)} · {r.createdAt?.slice(0, 10)}</div>
            </button>
          ))}
          {q.hasNextPage ? <Button variant="secondary" onClick={() => void q.fetchNextPage()}>Load more</Button> : null}
        </div>
        {cur ? <Detail key={cur.id} r={cur} onDone={() => setSel(undefined)} /> : <Card><p className="text-muted">Select a refund to review.</p></Card>}
      </div>
    </div>
  );
}
