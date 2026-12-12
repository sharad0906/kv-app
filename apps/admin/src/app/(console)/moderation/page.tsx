'use client';
import { useState } from 'react';
import type { Schemas } from '@kv/api-client';
import { friendly, t } from '@/lib/messages';
import { Button, Card, Field, IconChip, PageTitle, Pill, chipClass, humanize } from '@/components/ui';
import { useAdminReports, useAdminReviews, useCities, useModerateReview, useResolveReport, useSportRequests } from '@/lib/queries';
import { groupDemand, reportDecision, reviewDecision, stars } from '@/lib/moderation';

const Tabs = <T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { k: T; label: string }[]; label: string }) => (
  <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">{items.map((x) => <button key={x.k} role="tab" aria-selected={x.k === value} onClick={() => onChange(x.k)} className={chipClass(x.k === value)}>{x.label}</button>)}</div>
);
const errMsg = (e: unknown) => friendly((e as { code?: string }).code);

function ReviewRow({ r }: { r: Schemas['Review'] }) {
  const m = useModerateReview(); const [note, setNote] = useState(''); const [err, setErr] = useState<string>();
  const go = async (status: 'PUBLISHED' | 'HIDDEN') => { const d = reviewDecision(status, note); if (!d.body) { setErr(d.error); return; } setErr(undefined); try { await m.mutateAsync({ reviewId: r.id!, ...d.body }); } catch (e) { setErr(errMsg(e)); } };
  return (
    <Card className="space-y-2">
      <div className="flex justify-between"><span aria-label={`${r.stars} stars`} className="text-accent">{stars(r.stars)}</span><Pill status={r.status} /></div>
      <p className="text-sm">{r.body ?? <em className="text-muted">No text</em>}</p>
      <p className="text-xs text-muted">{r.authorLabel} · {r.createdAt?.slice(0, 10)}{r.coachReply ? ` · coach replied` : ''}</p>
      <Field label="Moderation note (required to hide)" value={note} onChange={(e) => setNote(e.target.value)} />
      {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}
      <div className="flex gap-2"><Button variant="secondary" disabled={m.isPending} onClick={() => void go('PUBLISHED')}>Publish</Button><Button variant="accent" disabled={m.isPending} onClick={() => void go('HIDDEN')}>Hide</Button></div>
    </Card>
  );
}
function Reviews() {
  const [s, setS] = useState<'FLAGGED' | 'PUBLISHED' | 'HIDDEN'>('FLAGGED'); const q = useAdminReviews(s); const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []);
  return (
    <div className="space-y-3">
      <Tabs label="Review status" value={s} onChange={setS} items={[{ k: 'FLAGGED', label: 'Flagged' }, { k: 'PUBLISHED', label: 'Published' }, { k: 'HIDDEN', label: 'Hidden' }]} />
      {q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? <p role="alert" className="text-danger">{errMsg(q.error)}</p> : !items.length ? <Card><p className="text-muted">No reviews here.</p></Card> : items.map((r) => <ReviewRow key={r.id} r={r} />)}
      {q.hasNextPage ? <Button variant="secondary" onClick={() => void q.fetchNextPage()}>Load more</Button> : null}
    </div>
  );
}
function ReportRow({ r, open }: { r: Schemas['Report']; open: boolean }) {
  const m = useResolveReport(); const [note, setNote] = useState(''); const [err, setErr] = useState<string>();
  const go = async (status: 'ACTIONED' | 'DISMISSED') => { const d = reportDecision(status, note); if (!d.body) { setErr(d.error); return; } setErr(undefined); try { await m.mutateAsync({ reportId: r.id!, ...d.body }); } catch (e) { setErr(errMsg(e)); } };
  return (
    <Card className="space-y-2">
      <div className="flex items-center justify-between"><span className="font-bold">{humanize(r.targetType)}</span><span className="flex items-center gap-2 text-xs text-muted">{r.createdAt?.slice(0, 10)} <Pill status={r.status} /></span></div>
      <p className="text-sm">{r.reason}</p><p className="break-all text-xs text-muted">Target {r.targetId}</p>
      {open ? <>
        <Field label="Resolution note" value={note} onChange={(e) => setNote(e.target.value)} />
        {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}
        <div className="flex gap-2"><Button variant="secondary" disabled={m.isPending} onClick={() => void go('DISMISSED')}>Dismiss</Button><Button variant="accent" disabled={m.isPending} onClick={() => void go('ACTIONED')}>Action taken</Button></div>
      </> : null}
    </Card>
  );
}
function Reports() {
  const [s, setS] = useState<'OPEN' | 'ACTIONED' | 'DISMISSED'>('OPEN'); const q = useAdminReports(s);
  return (
    <div className="space-y-3">
      <Tabs label="Report status" value={s} onChange={setS} items={[{ k: 'OPEN', label: 'Open' }, { k: 'ACTIONED', label: 'Actioned' }, { k: 'DISMISSED', label: 'Dismissed' }]} />
      {q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? <p role="alert" className="text-danger">{errMsg(q.error)}</p> : !q.data?.length ? <Card><p className="text-muted">No reports here.</p></Card> : q.data.map((r) => <ReportRow key={r.id} r={r} open={s === 'OPEN'} />)}
    </div>
  );
}
function Demand() {
  const q = useSportRequests(); const cities = useCities(); const name = (id?: string) => cities.data?.find((c) => c.id === id)?.name ?? 'Any city';
  const groups = groupDemand(q.data ?? [], name);
  return q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? ((q.error as { code?: string }).code === 'NOT_FOUND' ? <Card><p className="text-muted">The sport demand summary is not available on this server yet.</p></Card> : <p role="alert" className="text-danger">{errMsg(q.error)}</p>) : !groups.length ? <Card><p className="text-muted">No sport requests yet.</p></Card> : (
    <div className="space-y-2">{groups.map((g) => <Card key={g.sport}><div className="flex items-center justify-between"><span className="flex items-center gap-3 font-bold"><IconChip icon="users" />{humanize(g.sport)}</span><span className="text-xl font-extrabold text-primary">{g.total}</span></div><p className="text-sm text-muted">{g.cities.map((c) => `${c.city} ${c.count}`).join(' · ')}</p></Card>)}</div>
  );
}

/** A05 Moderation (US-ADMIN-05) */
export default function Page() {
  const [tab, setTab] = useState<'reviews' | 'reports' | 'demand'>('reviews');
  return (
    <div className="space-y-4">
      <PageTitle>A05 · {t.nav.moderation}</PageTitle>
      <Tabs label="Moderation area" value={tab} onChange={setTab} items={[{ k: 'reviews', label: 'Reviews' }, { k: 'reports', label: 'Reports' }, { k: 'demand', label: 'Sport requests' }]} />
      {tab === 'reviews' ? <Reviews /> : tab === 'reports' ? <Reports /> : <Demand />}
    </div>
  );
}
