'use client';
import { useState } from 'react';
import { friendly, t } from '@/lib/messages';
import { Button, Card, Field, PageTitle, Pill, humanize } from '@/components/ui';
import { useAdminUsers, useSuspendUser } from '@/lib/queries';
import { canSearch, roleLabel, suspendBody } from '@/lib/moderation';

/** A02 Users (US-ADMIN-02): search by name/phone, suspend with a reason */
export default function Page() {
  const [q, setQ] = useState(''); const [term, setTerm] = useState(''); const users = useAdminUsers(term); const sus = useSuspendUser();
  const [reason, setReason] = useState<Record<string, string>>({}); const [err, setErr] = useState<Record<string, string>>({});
  const go = async (id: string, suspended: boolean) => {
    const d = suspendBody(suspended, reason[id] ?? ''); if (!d.body) { setErr((e) => ({ ...e, [id]: d.error! })); return; }
    setErr((e) => ({ ...e, [id]: '' }));
    try { await sus.mutateAsync({ userId: id, ...d.body }); setReason((r) => ({ ...r, [id]: '' })); } catch (e) { setErr((x) => ({ ...x, [id]: friendly((e as { code?: string }).code) })); }
  };
  return (
    <div className="space-y-4">
      <PageTitle>A02 · {t.nav.users}</PageTitle>
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (canSearch(q)) setTerm(q); }}>
        <div className="max-w-sm flex-1"><Field label="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Button type="submit" disabled={!canSearch(q)}>Search</Button>
      </form>
      {!term ? <p className="text-muted">Enter at least 2 characters.</p> : users.isLoading ? <p className="text-muted">Loading…</p> : users.isError ? <p role="alert" className="text-danger">{friendly((users.error as { code?: string }).code)}</p> : !users.data?.length ? <Card><p className="text-muted">No users found.</p></Card> : (
        <div className="grid gap-3 xl:grid-cols-2">
          {users.data.map((u) => (
            <Card key={u.id} className="space-y-2">
              <div className="flex justify-between gap-2"><div className="flex items-center gap-3"><span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-sm font-extrabold text-primary">{(u.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span><div><div className="font-bold">{u.name || '—'}</div><div className="text-sm text-muted">{u.phone}</div></div></div>{u.isSuspended ? <Pill status="SUSPENDED" /> : <Pill tone="blue" label={humanize(roleLabel(u))} />}</div>
              <Field label="Reason" value={reason[u.id!] ?? ''} onChange={(e) => setReason((r) => ({ ...r, [u.id!]: e.target.value }))} error={err[u.id!] || undefined} />
              <Button variant={u.isSuspended ? 'secondary' : 'accent'} disabled={sus.isPending} onClick={() => void go(u.id!, !u.isSuspended)}>{u.isSuspended ? 'Reinstate' : 'Suspend'}</Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
