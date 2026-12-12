'use client';
import { useState } from 'react';
import type { Schemas } from '@kv/api-client';
import { friendly, t } from '@/lib/messages';
import { Button, Card, Field, Hero, PageTitle, Pill, chipClass, humanize, td, th, tr } from '@/components/ui';
import { useDecision, useVerifications } from '@/lib/queries';
import { REJECT_TEMPLATES, canDecide, isImage, isPdf, slaOf } from '@/lib/verification';

type Item = Schemas['VerificationItem'];
const tone = { ok: 'bg-success-soft text-success', warn: 'bg-warning-soft text-[#B45309]', late: 'bg-danger-soft text-danger' } as const;

function DocViewer({ docs }: { docs: NonNullable<Item['documents']> }) {
  const [open, setOpen] = useState(0);
  if (!docs.length) return <p className="text-sm text-muted">No documents attached.</p>;
  const d = docs[Math.min(open, docs.length - 1)];
  return (
    <div className="space-y-2">
      <div role="tablist" aria-label="Documents" className="flex flex-wrap gap-2">
        {docs.map((x, i) => <button key={x.credentialId ?? i} role="tab" aria-selected={i === open} onClick={() => setOpen(i)} className={chipClass(i === open)}>{humanize(x.type)}</button>)}
      </div>
      <div className="min-h-64 overflow-hidden rounded-md border border-line bg-subtle">
        {d.url && isImage(d.url) ? <img src={d.url} alt={`${d.type} document`} className="max-h-[480px] w-full object-contain" /> :
          d.url && isPdf(d.url) ? <iframe src={d.url} title={`${d.type} document`} className="h-[480px] w-full" /> :
          <div className="p-4 text-sm">Preview unavailable. <a className="font-semibold text-primary underline" href={d.url} target="_blank" rel="noreferrer">Open document</a></div>}
      </div>
    </div>
  );
}

function Detail({ item, onDone }: { item: Item; onDone: () => void }) {
  const decide = useDecision();
  const [reason, setReason] = useState(''); const [police, setPolice] = useState(false); const [verified, setVerified] = useState<string[]>([]);
  const [err, setErr] = useState<string>();
  const coachId = item.coach?.id!; const sportCode = item.sportCode!;
  const go = async (decision: 'APPROVE' | 'REJECT' | 'REQUEST_INFO') => {
    if (!canDecide(decision, reason)) { setErr('A reason is required'); return; }
    setErr(undefined);
    try { await decide.mutateAsync({ coachId, sportCode, decision, ...(reason ? { reason } : {}), ...(decision === 'APPROVE' ? { policeVerified: police, verifiedCredentialIds: verified } : {}) }); onDone(); }
    catch (e) { setErr(friendly((e as { code?: string }).code)); }
  };
  const docs = item.documents ?? [];
  return (
    <Card className="space-y-4" >
      <Hero className="space-y-3"><h2 className="text-xl font-extrabold">{item.coach?.displayName} · {humanize(sportCode)}</h2><div className="flex flex-wrap gap-2"><Pill status={item.coach?.kycStatus} label={`KYC ${humanize(item.coach?.kycStatus).toLowerCase()}`} /><Pill tone={item.coach?.payout?.verified ? 'green' : 'yellow'} label={`Payout ${item.coach?.payout?.verified ? 'verified' : 'unverified'}`} /><Pill tone="blue" label={`Profile ${item.coach?.completenessPct}%`} /></div></Hero>
      <p className="text-sm">{item.coach?.bio}</p>
      <DocViewer docs={docs} />
      <fieldset className="space-y-2"><legend className="text-sm font-bold">On approval</legend>
        {docs.map((d) => (
          <label key={d.credentialId} className="flex min-h-11 items-center gap-2 text-sm"><input className="size-5" type="checkbox" checked={verified.includes(d.credentialId!)} onChange={(e) => setVerified(e.target.checked ? [...verified, d.credentialId!] : verified.filter((x) => x !== d.credentialId))} />Mark {d.type} as verified</label>
        ))}
        <label className="flex min-h-11 items-center gap-2 text-sm"><input className="size-5" type="checkbox" checked={police} onChange={(e) => setPolice(e.target.checked)} />Police verification confirmed (allows coaching minors)</label>
      </fieldset>
      <div className="space-y-2">
        <label className="block text-sm font-bold" htmlFor="tmpl">Reason template</label>
        <select id="tmpl" className="h-11 w-full rounded-md border border-line bg-card px-2 text-sm" value="" onChange={(e) => e.target.value && setReason(e.target.value)}>
          <option value="">Choose a template…</option>{REJECT_TEMPLATES.map((x) => <option key={x}>{x}</option>)}
        </select>
        <Field label="Reason (required to reject or request info)" value={reason} onChange={(e) => setReason(e.target.value)} error={err} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => go('APPROVE')} disabled={decide.isPending}>Approve</Button>
        <Button variant="secondary" onClick={() => go('REQUEST_INFO')} disabled={decide.isPending}>Request more info</Button>
        <Button variant="accent" onClick={() => go('REJECT')} disabled={decide.isPending}>Reject</Button>
      </div>
    </Card>
  );
}

export default function VerificationQueue() {
  const q = useVerifications('SUBMITTED'); const [sel, setSel] = useState<string>();
  const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const key = (i: Item) => `${i.coach?.id}:${i.sportCode}`;
  const current = items.find((i) => key(i) === sel);
  return (
    <div className="space-y-4">
      <PageTitle count={items.length || undefined}>A01 · {t.nav.verification}</PageTitle>
      {q.isLoading ? <p role="status" className="text-muted">{t.loading}</p> : q.isError ? (
        <Card><p role="alert">{friendly((q.error as { code?: string }).code)}</p><Button variant="secondary" onClick={() => q.refetch()}>{t.retry}</Button></Card>
      ) : !items.length ? <Card><p className="font-semibold">No coaches waiting for review.</p><p className="text-sm text-muted">New submissions appear here, oldest first.</p></Card> : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="space-y-3">
            <Card className="overflow-x-auto p-0 px-4"><table className="w-full text-left text-sm">
              <caption className="sr-only">Submitted coach sports, oldest first</caption>
              <thead><tr><th className={th}>Coach</th><th className={th}>Sport</th><th className={th}>Submitted</th><th className={th}>SLA (48 h)</th></tr></thead>
              <tbody>
                {items.map((i) => { const s = slaOf(i.slaHoursLeft); return (
                  <tr key={key(i)} aria-selected={key(i) === sel} className={`cursor-pointer ${tr} ${key(i) === sel ? 'bg-primary-soft' : 'hover:bg-subtle'}`} onClick={() => setSel(key(i))}>
                    <td className="py-1"><button className="min-h-11 text-left font-semibold" onClick={() => setSel(key(i))}>{i.coach?.displayName}</button></td>
                    <td className={td}>{humanize(i.sportCode)}</td><td className={`${td} whitespace-nowrap`}>{i.submittedAt ? new Date(i.submittedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) : '—'}</td>
                    <td className={td}><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${tone[s.tone]}`}>{s.label}</span></td>
                  </tr>); })}
              </tbody>
            </table></Card>
            {q.hasNextPage ? <Button variant="secondary" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>Load more</Button> : null}
          </div>
          {current ? <Detail key={sel} item={current} onDone={() => setSel(undefined)} /> : <Card className="text-sm text-muted">Select a submission to review documents.</Card>}
        </div>
      )}
    </div>
  );
}
