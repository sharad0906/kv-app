'use client';
import { useState } from 'react';
import { friendly } from '@/lib/messages';
import { Button, Card } from '@/components/ui';
import { useApprovePayouts, usePayouts } from '@/lib/queries';
import { PAYOUT_TABS, canApprove, inr, toCsv, totals } from '@/lib/payouts';

/** A06 Payouts (US-ADMIN-06): weekly batch preview, approve, CSV export, failed retry */
export default function Page() {
  const [tab, setTab] = useState(PAYOUT_TABS[0]); const q = usePayouts(tab.status); const approve = useApprovePayouts();
  const [sel, setSel] = useState<string[]>([]); const [err, setErr] = useState<string>(); const [ok, setOk] = useState(false);
  const items = q.data?.items ?? []; const tot = totals(items); const ids = sel.filter((id) => items.some((p) => p.id === id));
  const run = async (list: string[]) => { setErr(undefined); setOk(false); try { await approve.mutateAsync(list); setSel([]); setOk(true); } catch (e) { setErr(friendly((e as { code?: string }).code)); } };
  const exportCsv = () => { const url = URL.createObjectURL(new Blob([toCsv(items)], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = `payouts-${tab.key}.csv`; a.click(); URL.revokeObjectURL(url); };
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold">A06 · Payouts</h1>
      <div className="flex gap-2" role="tablist">{PAYOUT_TABS.map((x) => <button key={x.key} role="tab" aria-selected={x.key === tab.key} onClick={() => { setTab(x); setSel([]); }} className={`rounded-full px-4 py-2 text-sm font-semibold ${x.key === tab.key ? 'bg-primary text-white' : 'bg-card border border-border'}`}>{x.label}</button>)}</div>
      {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}
      {ok ? <p role="status" className="text-sm font-semibold text-success">Approval submitted</p> : null}
      {q.isLoading ? <p>Loading…</p> : q.isError ? <Card><p>Could not load payouts.</p><Button onClick={() => void q.refetch()}>Retry</Button></Card> : !items.length ? <Card><p className="text-muted">No payouts in this state.</p></Card> : (
        <Card className="space-y-3 overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="text-left text-muted"><th /><th>Payee</th><th>Period</th><th>Gross</th><th>Commission</th><th>GST</th><th>Refunds</th><th>Net</th><th>Status</th></tr></thead>
            <tbody>{items.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td>{canApprove(p) ? <input type="checkbox" aria-label={`Select ${p.payeeName}`} checked={sel.includes(p.id!)} onChange={(e) => setSel(e.target.checked ? [...sel, p.id!] : sel.filter((x) => x !== p.id))} /> : null}</td>
                <td className="font-semibold">{p.payeeName}</td><td>{p.periodStart} → {p.periodEnd}</td><td>{inr(p.grossPaise)}</td><td>{inr(p.commissionPaise)}</td><td>{inr(p.gstOnCommissionPaise)}</td><td>{inr(p.refundsPaise)}</td><td className="font-bold">{inr(p.netPaise)}</td><td>{p.status}</td>
              </tr>))}
            </tbody>
            <tfoot><tr className="border-t border-border font-bold"><td /><td>Total</td><td /><td>{inr(tot.gross)}</td><td>{inr(tot.commission)}</td><td>{inr(tot.gst)}</td><td>{inr(tot.refunds)}</td><td>{inr(tot.net)}</td><td /></tr></tfoot></table>
          <div className="flex gap-2">
            {items.some(canApprove) ? <Button disabled={!ids.length || approve.isPending} onClick={() => void run(ids)}>{tab.status === 'FAILED' ? 'Retry selected' : 'Approve selected'} ({ids.length})</Button> : null}
            {items.some(canApprove) ? <Button variant="secondary" onClick={() => setSel(items.filter(canApprove).map((p) => p.id!))}>Select all</Button> : null}
            <Button variant="secondary" onClick={exportCsv}>Export CSV</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
