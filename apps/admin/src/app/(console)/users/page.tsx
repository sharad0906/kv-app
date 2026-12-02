'use client';
import { useState } from 'react';
import { friendly, t } from '@/lib/messages';
import { Button, Card, Field } from '@/components/ui';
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
      <h1 className="text-[22px] font-extrabold">A02 · {t.nav.users}</h1>
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (canSearch(q)) setTerm(q); }}>
        <div className="max-w-sm flex-1"><Field label="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Button type="submit" disabled={!canSearch(q)}>Search</Button>
      </form>
      {!term ? <p className="text-muted">Enter at least 2 characters.</p> : users.isLoading ? <p className="text-muted">Loading…</p> : users.isError ? <p role="alert" className="text-danger">{friendly((users.error as { code?: string }).code)}</p> : !users.data?.length ? <Card><p className="text-muted">No users found.</p></Card> : (
        <div className="space-y-2">
          {users.data.map((u) => (
            <Card key={u.id} className="space-y-2">
              <div className="flex justify-between gap-2"><div><span className="font-bold">{u.name || '—'}</span> <span className="text-sm text-muted">{u.phone}</span></div><span className={`text-xs font-bold ${u.isSuspended ? 'text-danger' : 'text-muted'}`}>{u.isSuspended ? 'SUSPENDED' : roleLabel(u)}</span></div>
              <Field label="Reason" value={reason[u.id!] ?? ''} onChange={(e) => setReason((r) => ({ ...r, [u.id!]: e.target.value }))} error={err[u.id!] || undefined} />
              <Button variant={u.isSuspended ? 'secondary' : 'accent'} disabled={sus.isPending} onClick={() => void go(u.id!, !u.isSuspended)}>{u.isSuspended ? 'Reinstate' : 'Suspend'}</Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
