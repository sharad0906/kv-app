import { t } from '@/lib/messages';
import { Card } from '@/components/ui';
export default function Page() { return <Card><h1 className="text-[22px] font-extrabold">A06 · {t.nav.payouts}</h1><p className="mt-2 text-muted">{t.soon}</p></Card>; }
