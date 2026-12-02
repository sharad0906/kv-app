import { t } from '@/lib/messages';
import { Card } from '@/components/ui';
export default function Page() { return <Card><h1 className="text-[22px] font-extrabold">A05 · {t.nav.moderation}</h1><p className="mt-2 text-muted">{t.soon}</p></Card>; }
