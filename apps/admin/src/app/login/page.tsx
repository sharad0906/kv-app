'use client';
import { useState } from 'react';
import { Logo } from '@/components/Logo';
import { useRouter } from 'next/navigation';
import { unwrap } from '@kv/api-client';
import { api, signIn } from '@/lib/auth';
import { friendly, t } from '@/lib/messages';
import { Button, Card, Field } from '@/components/ui';

export default function Login() {
  const router = useRouter();
  const [phone, setPhone] = useState(''); const [otp, setOtp] = useState(''); const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | undefined>(); const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[6-9][0-9]{9}$/.test(phone)) { setErr(t.invalidPhone); return; }
    setBusy(true); setErr(undefined);
    try { unwrap(await api.POST('/auth/otp', { body: { phone } })); setSent(true); } catch (x) { setErr(friendly((x as { code?: string }).code)); }
    setBusy(false);
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(undefined);
    const r = await signIn(phone, otp);
    setBusy(false);
    if (r.ok) router.replace('/verification');
    else setErr(r.code === 'FORBIDDEN' ? t.notAdmin : friendly(r.code));
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-sm items-center px-4">
      <Card className="w-full space-y-4 p-6">
        <div className="flex items-center gap-3"><Logo size={44} /><h1 className="text-[22px] font-extrabold text-navy">{t.title}</h1></div>
        {!sent ? (
          <form onSubmit={send} className="space-y-4">
            <Field label={t.phone} inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} error={err} autoFocus />
            <Button className="w-full" disabled={busy || phone.length < 10}>{t.sendOtp}</Button>
          </form>
        ) : (
          <form onSubmit={verify} className="space-y-4">
            <Field label={t.otp} inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} error={err} autoFocus autoComplete="one-time-code" />
            <Button className="w-full" disabled={busy || otp.length < 6}>{t.signIn}</Button>
          </form>
        )}
      </Card>
    </main>
  );
}
