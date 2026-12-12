'use client';
import { useState } from 'react';
import { friendly } from '@/lib/messages';
import { Button, Card, Field } from '@/components/ui';
import { useAudit, useDisputes, useResolve } from '@/lib/queries2';
import { resolveBody, scoreLine, sideNames } from '@/lib/phase2';

const code = (e: unknown) => (e as { code?: string }).code;

/** A09 Match dispute queue with rally audit; resolve = confirm (rates) or void */
export default function Page() {
  const q = useDisputes(); const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []); const [sel, setSel] = useState<string>(); const m = items.find((x) => x.id === sel);
  const audit = useAudit(sel); const resolve = useResolve(); const [note, setNote] = useState(''); const [err, setErr] = useState<string>();
  const go = async (a: 'CONFIRM' | 'VOID') => { setErr(undefined); try { await resolve.mutateAsync({ id: sel!, body: resolveBody(a, note) }); setSel(undefined); setNote(''); } catch (e) { setErr(friendly(code(e))); } };
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold">A09 · Match disputes</h1>
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-2">
          {q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? <p role="alert" className="text-danger">{friendly(code(q.error))}</p> : !items.length ? <p className="text-muted">No disputed matches.</p> : items.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} aria-label={`Dispute ${sideNames(x, 1)} vs ${sideNames(x, 2)}`} className={`block min-h-11 w-full rounded-md border p-3 text-left ${x.id === sel ? 'border-primary bg-primary-soft' : 'border-line bg-card'}`}>
              <div className="font-bold">{sideNames(x, 1)} vs {sideNames(x, 2)}</div><div className="text-sm text-muted">{scoreLine(x)} · {x.kind}</div>
            </button>))}
          {q.hasNextPage ? <Button variant="secondary" onClick={() => void q.fetchNextPage()}>Load more</Button> : null}
        </div>
        {m ? (
          <Card className="space-y-3">
            <div><h2 className="text-lg font-extrabold">{sideNames(m, 1)} vs {sideNames(m, 2)}</h2><p className="text-sm text-muted">Submitted score {scoreLine(m)} · winner side {m.winnerSide ?? '–'}</p></div>
            <p className="text-sm"><span className="text-muted">Dispute reason: </span>{m.disputeReason ?? '–'}</p>
            <div><h3 className="font-bold">Rally audit</h3>
              {audit.isLoading ? <p className="text-sm text-muted">Loading…</p> : !(audit.data?.items ?? []).length ? <p className="text-sm text-muted">No audit entries.</p> : (
                <ul className="max-h-60 overflow-y-auto text-sm" aria-label="Rally audit">{(audit.data?.items ?? []).map((a) => <li key={a.id} className="flex justify-between border-b border-line py-1"><span><b>{a.action}</b> by {a.actorName ?? a.actorId}</span><span className="text-muted">{a.at.slice(0, 19).replace('T', ' ')}</span></li>)}</ul>)}
            </div>
            <Field label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}
            <div className="flex gap-2"><Button disabled={resolve.isPending} onClick={() => void go('CONFIRM')}>Confirm result (rates)</Button><Button variant="secondary" disabled={resolve.isPending} onClick={() => void go('VOID')}>Void match</Button></div>
          </Card>) : <p className="text-muted">Select a dispute.</p>}
      </div>
    </div>
  );
}
