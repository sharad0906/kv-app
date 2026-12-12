'use client';
import { useState } from 'react';
import { friendly } from '@/lib/messages';
import { Button, Card, Field, FormDots, PageTitle, Pill, RankBadge, SectionTitle, chipClass, humanize, td, th, tr } from '@/components/ui';
import { useRequestContact, useSelectorRequests, useShortlistActions, useShortlistPlayers, useShortlists, useSelectorSearch } from '@/lib/queries2';
import { canRequestContact, contactLabel, emptyFilters, type SelFilters } from '@/lib/phase2';

const code = (e: unknown) => (e as { code?: string }).code;
const sel = 'mt-1 h-12 w-full rounded-md border border-line bg-card px-2 text-sm';

function Shortlist({ id }: { id: string }) {
  const q = useShortlistPlayers(id); const { drop } = useShortlistActions();
  return (
    <ul className="space-y-1" aria-label="Shortlist players">
      {q.isLoading ? <li className="text-sm text-muted">Loading…</li> : !(q.data ?? []).length ? <li className="text-sm text-muted">No players yet.</li> : (q.data ?? []).map((x) => (
        <li key={x.player?.playerId} className="flex items-start justify-between gap-2 rounded-xl border border-hairline p-3 text-sm">
          <div className="space-y-1"><div><b>{x.player?.displayName}</b> <span className="font-extrabold text-primary">{x.player?.rating ?? '–'}</span></div><div className="flex items-center gap-2"><FormDots form={x.player?.form} /><span className="text-xs text-muted">contact {contactLabel(x.player?.contactStatus)}</span></div>{x.note ? <div className="text-muted">Note: {x.note}</div> : null}</div>
          <Button variant="secondary" className="h-9" onClick={() => drop.mutate({ id, playerId: x.player!.playerId! })}>Remove</Button>
        </li>))}
    </ul>
  );
}

/** A11 Selector workspace: search players, shortlists with private notes, contact status (Phase 2 section 8) */
export default function Page() {
  const [f, setF] = useState<SelFilters>(emptyFilters()); const [run, setRun] = useState<SelFilters | null>(null); const q = useSelectorSearch(run ?? f, !!run);
  const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []); const lists = useShortlists(); const a = useShortlistActions(); const [cur, setCur] = useState<string>(); const [newName, setNewName] = useState(''); const [note, setNote] = useState(''); const [err, setErr] = useState<string>();
  const req = useRequestContact(); const reqs = useSelectorRequests(); const [msg, setMsg] = useState('');
  const ask = async (playerId: string) => { setErr(undefined); try { await req.mutateAsync({ playerId, ...(msg.trim() ? { message: msg.trim() } : {}) }); } catch (e) { setErr(friendly(code(e))); } };
  const set = (p: Partial<SelFilters>) => setF((x) => ({ ...x, ...p }));
  const target = cur ?? lists.data?.[0]?.id;
  const add = async (playerId: string) => { if (!target) { setErr('Create a shortlist first'); return; } setErr(undefined); try { await a.add.mutateAsync({ id: target, body: { playerId, ...(note.trim() ? { note: note.trim() } : {}) } }); } catch (e) { setErr(friendly(code(e))); } };
  return (
    <div className="space-y-4">
      <PageTitle>A11 · Selector workspace</PageTitle>
      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Field label="State" value={f.state} onChange={(e) => set({ state: e.target.value })} />
          <label className="text-[11px] font-semibold text-muted">Age band<select className={sel} value={f.ageBand} onChange={(e) => set({ ageBand: e.target.value })}><option value="">Any</option>{['U12', 'U14', 'U16', 'U18', 'U23', 'OPEN'].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="text-[11px] font-semibold text-muted">Gender<select className={sel} value={f.gender} onChange={(e) => set({ gender: e.target.value })}><option value="">Any</option><option value="MALE">Male</option><option value="FEMALE">Female</option></select></label>
          <Field label="Min rating" inputMode="numeric" value={f.minRating} onChange={(e) => set({ minRating: e.target.value })} />
          <Field label="Min win rate (%)" inputMode="numeric" value={f.minWinRate} onChange={(e) => set({ minWinRate: e.target.value })} />
          <Field label="Min matches" inputMode="numeric" value={f.minMatches} onChange={(e) => set({ minMatches: e.target.value })} />
        </div>
        <Button onClick={() => setRun({ ...f })}>Search players</Button>
      </Card>
      {err ? <p role="alert" className="text-danger">{err}</p> : null}
      <div className="grid gap-4 md:grid-cols-[1.6fr_1fr]">
        <div className="space-y-2">
          {!run ? <p className="text-muted">Set filters and search.</p> : q.isLoading ? <p className="text-muted">Loading…</p> : q.isError ? <p role="alert" className="text-danger">{friendly(code(q.error))}</p> : !items.length ? <p className="text-muted">No players match.</p> : (
            <Card className="overflow-x-auto p-0"><table className="w-full text-sm" aria-label="Players"><thead><tr><th className={`${th} pl-4`}>#</th><th className={th}>Player</th><th className={th}>Rating</th><th className={th}>Win %</th><th className={th}>Matches</th><th className={th}>Form</th><th className={th}>Contact</th><th className={th} /></tr></thead>
              <tbody>{items.map((p, i) => (
                <tr key={p.playerId} className={tr}><td className={`${td} w-14 pl-4`}><RankBadge rank={i + 1} /></td><td className={td}><b className="whitespace-nowrap">{p.displayName}</b><div className="text-xs text-muted">{[p.cityName, p.ageBand === 'OPEN' ? 'Open' : p.ageBand, humanize(p.gender)].filter(Boolean).join(' · ')}</div></td><td className={`${td} text-base font-extrabold text-primary`}>{p.rating ?? '–'}</td><td className={td}>{Math.round((p.winRate ?? 0) * 100)}</td><td className={td}>{p.matches}</td><td className={td}><FormDots form={p.form} /></td><td className={td}><Pill tone={p.contactStatus === 'ACCEPTED' ? 'green' : p.contactStatus === 'REQUESTED' ? 'yellow' : p.contactStatus === 'DECLINED' ? 'red' : 'grey'} label={contactLabel(p.contactStatus)} /></td>
                  <td className={`${td} space-x-1 whitespace-nowrap pr-4`}><Button variant="secondary" className="h-9" onClick={() => void add(p.playerId!)} aria-label={`Shortlist ${p.displayName}`}>Shortlist</Button>{canRequestContact(p.contactStatus) ? <Button className="h-9" disabled={req.isPending} onClick={() => void ask(p.playerId!)} aria-label={`Request contact ${p.displayName}`}>Request contact</Button> : null}</td></tr>))}</tbody></table></Card>)}
          {q.hasNextPage ? <Button variant="secondary" onClick={() => void q.fetchNextPage()}>Load more</Button> : null}
          <Field label="Message sent with a contact request (optional)" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={300} />
          <p className="text-xs text-muted">Contact is by in-app request, accepted by the player or a parent (minors need a parent). The number is shown only after they accept.</p>
          <div className="space-y-2" aria-label="Contact requests"><SectionTitle count={reqs.data?.length || undefined}>My contact requests</SectionTitle>
            {!(reqs.data ?? []).length ? <p className="text-sm text-muted">None yet.</p> : (reqs.data ?? []).map((r) => <div key={r.id} className="flex items-center justify-between rounded-xl border border-hairline bg-card p-3 text-sm"><span className="flex items-center gap-2"><b>{r.player?.displayName}</b><Pill status={r.status === 'PENDING' ? 'REQUESTED' : r.status} label={contactLabel(r.status === 'PENDING' ? 'REQUESTED' : r.status)} /></span><span>{r.status === 'ACCEPTED' && r.contactPhone ? <b>{r.contactPhone}</b> : null}</span></div>)}</div>
        </div>
        <Card className="space-y-3">
          <SectionTitle count={lists.data?.length || undefined}>Shortlists</SectionTitle>
          <div className="flex gap-2"><div className="flex-1"><Field label="New shortlist" value={newName} onChange={(e) => setNewName(e.target.value)} /></div><Button className="mt-5" disabled={newName.trim().length < 2} onClick={() => { a.create.mutate({ name: newName.trim() }, { onSuccess: (s) => { setNewName(''); setCur(s.id); } }); }}>Create</Button></div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Shortlists">{(lists.data ?? []).map((s) => <button key={s.id} role="tab" aria-selected={s.id === target} onClick={() => setCur(s.id)} className={chipClass(s.id === target)}>{s.name} ({s.playerCount ?? 0})</button>)}</div>
          <Field label="Private note for the next player you add" value={note} onChange={(e) => setNote(e.target.value)} />
          {target ? <><Shortlist id={target} /><Button variant="secondary" onClick={() => a.remove.mutate(target, { onSuccess: () => setCur(undefined) })}>Delete shortlist</Button></> : <p className="text-sm text-muted">No shortlists yet.</p>}
        </Card>
      </div>
    </div>
  );
}
