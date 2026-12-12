'use client';
import { useState } from 'react';
import type { Schemas } from '@kv/api-client';
import { friendly } from '@/lib/messages';
import { Button, Card, Field } from '@/components/ui';
import { useAdminUsers } from '@/lib/queries';
import { useCompEntries, useCompetition, useCompetitionAdmin, useCompetitions, useCompFixture } from '@/lib/queries2';
import { CATEGORIES, NEXT, buildCompetition, canCancel, addScorer, canGenerate, catLabel, confirmedCount, emptyForm, scoreLine, sideNames, type CompForm } from '@/lib/phase2';

const code = (e: unknown) => (e as { code?: string }).code;

function Builder({ onDone }: { onDone: (id: string) => void }) {
  const { create } = useCompetitionAdmin(); const [f, setF] = useState<CompForm>(emptyForm()); const [err, setErr] = useState<string>();
  const set = (p: Partial<CompForm>) => setF((x) => ({ ...x, ...p }));
  const setCat = (c: (typeof CATEGORIES)[number], p: Partial<CompForm['cats'][typeof c]>) => setF((x) => ({ ...x, cats: { ...x.cats, [c]: { ...x.cats[c], ...p } } }));
  const go = async () => { const r = buildCompetition(f); if (!r.body) { setErr(r.error); return; } setErr(undefined); try { const c = await create.mutateAsync(r.body); setF(emptyForm()); onDone(c.id); } catch (e) { setErr(friendly(code(e))); } };
  return (
    <Card className="space-y-3" >
      <h2 className="text-lg font-extrabold">New tournament</h2>
      <p className="text-sm text-muted">Badminton. No entry fees.</p>
      <Field label="Name" value={f.name} onChange={(e) => set({ name: e.target.value })} />
      <Field label="Venue" value={f.venueName} onChange={(e) => set({ venueName: e.target.value })} />
      <div className="grid grid-cols-2 gap-2"><Field label="Starts on (YYYY-MM-DD)" value={f.startsOn} onChange={(e) => set({ startsOn: e.target.value })} /><Field label="Ends on (YYYY-MM-DD)" value={f.endsOn} onChange={(e) => set({ endsOn: e.target.value })} /></div>
      <Field label="Description" value={f.description} onChange={(e) => set({ description: e.target.value })} />
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={f.funCommentary} onChange={(e) => set({ funCommentary: e.target.checked })} />Fun commentary (off by default for tournaments)</label>
      {CATEGORIES.map((c) => { const x = f.cats[c]; return (
        <div key={c} className="space-y-2 rounded-md border border-line p-2.5">
          <label className="flex min-h-11 items-center gap-2 font-bold"><input type="checkbox" checked={x.on} onChange={(e) => setCat(c, { on: e.target.checked })} aria-label={`Category ${catLabel(c)}`} />{catLabel(c)}</label>
          {x.on ? (
            <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
              <label>Fixture<select className="mt-1 h-11 w-full rounded-md border border-line bg-card px-2" value={x.fixtureType} onChange={(e) => setCat(c, { fixtureType: e.target.value as never })}><option value="KNOCKOUT">Knockout</option><option value="ROUND_ROBIN">Round robin</option></select></label>
              <label>Format<select className="mt-1 h-11 w-full rounded-md border border-line bg-card px-2" value={x.format} onChange={(e) => setCat(c, { format: e.target.value as never })}><option value="SINGLE_GAME">1 game</option><option value="BEST_OF_3">Best of 3</option><option value="BEST_OF_5">Best of 5</option></select></label>
              <label>Points<select className="mt-1 h-11 w-full rounded-md border border-line bg-card px-2" value={x.pointsPerGame} onChange={(e) => setCat(c, { pointsPerGame: Number(e.target.value) as never })}><option>11</option><option>15</option><option>21</option></select></label>
              <Field label="Max entries" inputMode="numeric" value={x.maxEntries} onChange={(e) => setCat(c, { maxEntries: e.target.value })} />
            </div>) : null}
        </div>); })}
      {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}
      <Button disabled={create.isPending} onClick={() => void go()}>Create tournament</Button>
    </Card>
  );
}

function Fixture({ id, category }: { id: string; category: Schemas['MatchCategory'] }) {
  const q = useCompFixture(id, category); const f = q.data; if (!f) return <p className="text-sm text-muted">{q.isLoading ? 'Loading…' : 'Fixture not drawn yet.'}</p>;
  return (
    <div className="space-y-2" aria-label={`Fixture ${catLabel(category)}`}>
      {f.table?.length ? <table className="w-full text-sm"><thead><tr className="text-left text-muted"><th>#</th><th>Team</th><th>P</th><th>W</th><th>GD</th><th>PD</th></tr></thead><tbody>{f.table.map((r) => <tr key={r.entryId}><td>{r.rank}</td><td>{r.label}</td><td>{r.played}</td><td>{r.wins}</td><td>{r.gameDiff}</td><td>{r.pointDiff}</td></tr>)}</tbody></table> : null}
      <div className="flex gap-4 overflow-x-auto">
        {(f.rounds ?? []).map((r) => (
          <div key={r.roundNo} className="min-w-52 space-y-2"><div className="text-sm font-bold">{r.name}</div>
            {(r.matches ?? []).map((m) => <div key={m.id} className="rounded-md border border-line p-2 text-sm"><div>{sideNames(m, 1)}</div><div>{sideNames(m, 2)}</div><div className="text-xs text-muted">{m.status} {scoreLine(m)}</div></div>)}
          </div>))}
      </div>
    </div>
  );
}

function Detail({ id }: { id: string }) {
  const q = useCompetition(id); const eq = useCompEntries(id); const { patch, generate } = useCompetitionAdmin(); const [err, setErr] = useState<string>(); const [scorers, setScorers] = useState<{ id: string; name: string }[] | null>(null); const [find, setFind] = useState(''); const found = useAdminUsers(find); const [open, setOpen] = useState<string>();
  const c = q.data; if (!c) return <p className="text-muted">{q.isLoading ? 'Loading…' : friendly(code(q.error))}</p>;
  const nx = NEXT[c.status]; const entries = eq.data ?? [];
  const run = async (fn: () => Promise<unknown>) => { setErr(undefined); try { await fn(); } catch (e) { setErr(friendly(code(e))); } };
  return (
    <Card className="space-y-4">
      <div><h2 className="text-lg font-extrabold">{c.name}</h2><p className="text-sm text-muted">{c.status} · {[c.venueName, c.startsOn, c.endsOn].filter(Boolean).join(' · ')} · by {c.organiserName}</p></div>
      <div className="flex flex-wrap gap-2">
        {nx ? <Button onClick={() => void run(() => patch.mutateAsync({ id, body: { status: nx.to } }))} disabled={patch.isPending}>{nx.label}</Button> : null}
        {canCancel(c.status) ? <Button variant="secondary" onClick={() => void run(() => patch.mutateAsync({ id, body: { status: 'CANCELLED' } }))} disabled={patch.isPending}>Cancel tournament</Button> : null}
        <Button variant="secondary" onClick={() => void run(() => patch.mutateAsync({ id, body: { funCommentary: !c.funCommentary } }))}>Fun commentary: {c.funCommentary ? 'on' : 'off'}</Button>
      </div>
      <div className="space-y-2">
        <h3 className="font-bold">Scorers</h3>
        <p className="text-sm text-muted">Assigned: {c.scorerUserIds?.length ?? 0}. A scorer is auto-assigned to each match from this list; scorers must not play in the match.</p>
        <Field label="Find a person by name or phone" value={find} onChange={(e) => setFind(e.target.value)} />
        {find.trim().length >= 2 ? <ul className="space-y-1 text-sm" aria-label="Matching users">{found.isLoading ? <li className="text-muted">Searching…</li> : !(found.data?.items ?? []).length ? <li className="text-muted">No users found.</li> : (found.data?.items ?? []).map((u) => (
          <li key={u.id} className="flex items-center justify-between"><span>{u.name} <span className="text-muted">{u.phone}</span></span><Button variant="secondary" className="h-9" onClick={() => setScorers((x) => addScorer(x ?? c.scorerUserIds.map((i) => ({ id: i, name: i.slice(0, 8) })), { id: u.id!, name: u.name ?? u.phone ?? '' }))}>Add</Button></li>))}</ul> : null}
        {scorers ? <ul className="text-sm" aria-label="Scorers to save">{scorers.map((x) => <li key={x.id} className="flex justify-between"><span>{x.name}</span><button className="text-danger underline" onClick={() => setScorers(scorers.filter((y) => y.id !== x.id))}>Remove</button></li>)}</ul> : null}
        <Button variant="secondary" disabled={!scorers || patch.isPending} onClick={() => void run(() => patch.mutateAsync({ id, body: { scorerUserIds: scorers!.map((x) => x.id) } }))}>Save scorers{scorers ? ` (${scorers.length})` : ''}</Button>
      </div>
      {c.categories.map((cat) => { const n = confirmedCount(entries, cat.category!); const ce = entries.filter((e) => e.category === cat.category); return (
        <div key={cat.category} className="space-y-2 rounded-md border border-line p-3">
          <div className="flex items-center justify-between"><h3 className="font-bold">{catLabel(cat.category)} <span className="text-sm font-normal text-muted">{cat.fixtureType} · {n} confirmed / {ce.length} entries</span></h3>
            <div className="flex gap-2">
              {canGenerate(c.status, cat, n) ? <Button onClick={() => void run(() => generate.mutateAsync({ id, body: { category: cat.category!, fixtureType: cat.fixtureType } }))} disabled={generate.isPending}>Generate fixture</Button> : null}
              {cat.fixtureGenerated ? <Button variant="secondary" onClick={() => setOpen(open === cat.category ? undefined : cat.category)}>{open === cat.category ? 'Hide fixture' : 'View fixture'}</Button> : null}
            </div></div>
          <ul className="text-sm">{ce.map((e) => <li key={e.id} className="flex justify-between"><span>{e.seed ? `#${e.seed} ` : ''}{(e.players ?? []).map((p) => p.displayName).join(' / ')}</span><span className="text-muted">{e.status}</span></li>)}</ul>
          {open === cat.category ? <Fixture id={id} category={cat.category!} /> : null}
        </div>); })}
      {err ? <p role="alert" className="text-sm font-semibold text-danger">{err}</p> : null}
    </Card>
  );
}

/** A08 Tournament builder, fixture and scorer assignment (Phase 2) */
export default function Page() {
  const q = useCompetitions(); const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []); const [sel, setSel] = useState<string>(); const [creating, setCreating] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-[22px] font-extrabold">A08 · Tournaments</h1><Button onClick={() => { setCreating(true); setSel(undefined); }}>New tournament</Button></div>
      <div className="grid gap-4 md:grid-cols-[1fr_1.6fr]">
        <div className="space-y-2">
          {q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? <p role="alert" className="text-danger">{friendly(code(q.error))}</p> : !items.length ? <p className="text-muted">No tournaments yet.</p> : items.map((c) => (
            <button key={c.id} onClick={() => { setSel(c.id); setCreating(false); }} aria-label={`Tournament ${c.name}`} className={`block min-h-11 w-full rounded-md border p-3 text-left ${c.id === sel ? 'border-primary bg-primary-soft' : 'border-line bg-card'}`}>
              <div className="font-bold">{c.name}</div><div className="text-sm text-muted">{c.status} · {c.categories.map((x) => catLabel(x.category)).join(', ')}</div>
            </button>))}
        </div>
        <div>{creating ? <Builder onDone={(id) => { setCreating(false); setSel(id); }} /> : sel ? <Detail id={sel} /> : <p className="text-muted">Select a tournament or create one.</p>}</div>
      </div>
    </div>
  );
}
