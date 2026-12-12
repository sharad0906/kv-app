'use client';
import { useEffect } from 'react';
import { Logo } from '@/components/Logo';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { allowedHrefs, api, canUseConsole, landingFor, signOut, useSession } from '@/lib/auth';
import { t } from '@/lib/messages';
import { Button } from '@/components/ui';

const NAV = [
  ['/verification', 'verification', 'A01'], ['/users', 'users', 'A02'], ['/refunds', 'refunds', 'A03'], ['/sports', 'sports', 'A04'],
  ['/moderation', 'moderation', 'A05'], ['/payouts', 'payouts', 'A06'], ['/academies', 'academies', 'A07'],
  ['/tournaments', 'tournaments', 'A08'], ['/disputes', 'disputes', 'A09'], ['/selector-approvals', 'selectors', 'A10'], ['/selector', 'selector', 'A11'],
] as const;

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter(); const path = usePathname();
  const { tokens, hydrated } = useSession();
  useEffect(() => { if (hydrated && !tokens) router.replace('/login'); }, [hydrated, tokens, router]);
  const me = useQuery({ queryKey: ['me'], enabled: !!tokens, queryFn: async () => unwrap(await api.GET('/me')) });
  useEffect(() => { if (me.data && !canUseConsole(me.data)) { signOut(); router.replace('/login'); } else if (me.data && !allowedHrefs(me.data, NAV.map((n) => n[0])).some((h) => path === h || path.startsWith(`${h}/`))) router.replace(landingFor(me.data)); }, [me.data, path, router]);
  const okHrefs = allowedHrefs(me.data, NAV.map((n) => n[0])); const nav = NAV.filter(([href]) => okHrefs.includes(href));

  if (!hydrated || !tokens || me.isLoading) return <div className="p-8 text-muted" role="status">{t.loading}</div>;
  if (me.isError) return <div className="p-8"><p role="alert">{t.loading}</p><Button variant="secondary" onClick={() => me.refetch()}>{t.retry}</Button></div>;
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 bg-navy p-4 text-white">
        <div className="mb-6 flex items-center gap-2 text-xl font-extrabold"><Logo size={32} />Whistle-Up</div>
        <nav aria-label="Admin" className="space-y-1">
          {nav.map(([href, key, code]) => (
            <Link key={href} href={href} aria-current={path === href || path.startsWith(`${href}/`) ? 'page' : undefined}
              className={`flex min-h-11 items-center justify-between rounded-md px-3 text-sm font-semibold ${path === href || path.startsWith(`${href}/`) ? 'bg-primary text-white' : 'text-[#B6C3DA] hover:bg-white/10'}`}>
              {t.nav[key]}<span className="text-[11px] opacity-70">{code}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex-1">
        <header className="flex h-14 items-center justify-between border-b border-line bg-card px-6">
          <span className="flex items-center gap-2.5 text-sm font-semibold"><span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-soft text-xs font-extrabold text-primary" aria-hidden>{(me.data?.name ?? 'A').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>{me.data?.name ?? me.data?.phoneMasked}</span>
          <Button variant="secondary" className="h-10" onClick={() => { signOut(); router.replace('/login'); }}>{t.signOut}</Button>
        </header>
        <main className="p-8">{children}</main>
      </div>
    </div>
  );
}
