import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Avatar, Button, Card, GradientBox, Icon, LogoMark, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { countdown, countdownKey } from './countdown';
import { feeLabel } from '../discover/format';
import { greetingPart } from '../dashboard/util';

/** Re-render every 30 s so countdowns stay fresh. */
export const useNow = (ms = 30000) => { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; };

export function Hero({ name, unread, sub }: { name: string; unread: number; sub?: string }) {
  const { t } = useTranslation();
  return (
    <GradientBox style={{ padding: 18, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><LogoMark size={32} /><Text weight={800} color="#fff">Whistle-Up</Text></View>
        <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={t('notif.bell', { n: unread })} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="bell" size={20} color="#fff" />{unread > 0 ? <View style={{ position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent }} /> : null}
        </Pressable>
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="xs" weight={600} color="#B6C3DA">{t(`dash.${greetingPart()}`)}</Text>
        <Text size={28} weight={800} color="#fff" testID="home-greeting">{t('home.hi', { name })}</Text>
        <Text variant="sm" color="#DCE6F8">{sub ?? t('home.heroSub')}</Text>
      </View>
    </GradientBox>
  );
}

/** Soft illustrated empty state: logo glyph on layered circles, with a CTA. */
export function Illustrated({ title, body, cta, onCta }: { title: string; body?: string; cta?: string; onCta?: () => void }) {
  return (
    <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 22 }}>
      <View style={{ width: 96, height: 96, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: colors.primarySoft }} />
        <View style={{ position: 'absolute', top: 2, right: 4, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.accentSoft }} />
        <View style={{ position: 'absolute', bottom: 6, left: 2, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, opacity: 0.6 }} />
        <View style={{ width: 56, height: 56 }}><LogoMark size={56} /></View>
      </View>
      <Text weight={800} size={16} style={{ textAlign: 'center' }}>{title}</Text>
      {body ? <Text variant="sm" color={colors.muted} style={{ textAlign: 'center' }}>{body}</Text> : null}
      {cta ? <Button compact title={cta} onPress={onCta} /> : null}
    </Card>
  );
}

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text variant="h2">{title}</Text>
      {action ? <Pressable onPress={onAction} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={700} color={colors.primary}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function NextCard({ s, now, onDirections, onCheckIn, onOpen }: { s: Schemas['StudentSession']; now: number; onDirections?: () => void; onCheckIn?: () => void; onOpen: () => void }) {
  const { t } = useTranslation(); const c = countdown(s.session?.startsAt, now);
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={s.session?.title} testID="next-session">
      <GradientBox radius={20} style={{ padding: 16, gap: 8 }}>
        {c ? <View style={{ alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}><Text variant="xs" weight={800} color="#fff" testID="countdown">{t(countdownKey(c), { m: c.m, h: c.h, d: c.d })}</Text></View> : null}
        <Text weight={800} color="#fff" size={19}>{s.session?.title}</Text>
        <Text variant="xs" color="#DCE6F8">{[s.session?.venue?.name, s.coach?.displayName, s.player?.displayName].filter(Boolean).join(' · ')}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {onDirections ? <Button compact variant="secondary" title={t('sess.directions')} onPress={onDirections} /> : null}
          {onCheckIn ? <Button compact variant="accent" title={t('sess.checkIn')} onPress={onCheckIn} /> : null}
        </View>
      </GradientBox>
    </Pressable>
  );
}

export function StatRow({ items }: { items: { label: string; value: string; sub?: string; icon: 'calendar' | 'trophy' | 'badge'; tone: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map((i) => (
        <Card key={i.label} style={{ flex: 1, padding: 12, gap: 4 }} accessibilityLabel={`${i.label} ${i.value}`}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: i.tone, alignItems: 'center', justifyContent: 'center' }}><Icon name={i.icon} size={16} color="#fff" /></View>
          <Text size={20} weight={800}>{i.value}</Text>
          <Text variant="label" weight={600} color={colors.muted}>{i.label}</Text>
          {i.sub ? <Text variant="label" color={colors.muted}>{i.sub}</Text> : null}
        </Card>
      ))}
    </View>
  );
}

export function RecoCarousel({ items }: { items: Schemas['CoachCard'][] }) {
  const { t } = useTranslation();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }} testID="reco-carousel">
      {items.map((c) => (
        <Pressable key={c.coachId} onPress={() => router.push(`/coaches/${c.coachId}`)} accessibilityRole="button" accessibilityLabel={c.displayName}>
          <Card style={{ width: 200, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={c.displayName ?? ''} uri={c.photoUrl} />
              <View style={{ flex: 1 }}><Text weight={700} numberOfLines={1}>{c.displayName}</Text><Text variant="label" color={colors.muted} numberOfLines={1}>{c.sportCode}{c.distanceKm != null ? ` · ${t('disc.km', { n: c.distanceKm })}` : ''}</Text></View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {c.ratingAvg != null ? <Text variant="sm" weight={700} color={colors.accent}>★ {c.ratingAvg.toFixed(1)}</Text> : null}
              {c.coachScore != null ? <Text variant="label" weight={700} color={colors.primary}>{t('disc.score', { n: c.coachScore })}</Text> : null}
            </View>
            <Text variant="xs" weight={700}>{feeLabel(c, t)}</Text>
            {c.availabilityLine ? <Text variant="label" weight={600} color={colors.successText} numberOfLines={2}>{c.availabilityLine}</Text> : null}
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function BoardTeaser({ rows }: { rows: Schemas['LeaderboardEntry'][] }) {
  const medal = ['#F5B301', '#9AA5B8', '#C27B3C'];
  return (
    <Card style={{ gap: 6, paddingVertical: 8 }}>
      {rows.map((r, i) => (
        <View key={r.entityId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, backgroundColor: r.isMe ? colors.primarySoft : undefined, borderRadius: 12, paddingHorizontal: 6 }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: medal[i] ?? colors.border, alignItems: 'center', justifyContent: 'center' }}><Text variant="xs" weight={800} color="#fff">{r.rank}</Text></View>
          <Avatar name={r.displayName ?? ''} uri={r.avatarUrl} size="sm" />
          <Text weight={600} style={{ flex: 1 }} numberOfLines={1}>{r.displayName}</Text>
          <Text weight={800} color={colors.primary}>{r.score}</Text>
        </View>
      ))}
    </Card>
  );
}

export function Badges({ items }: { items: { code?: string; label?: string }[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
      {items.map((b) => (
        <View key={b.code} style={{ alignItems: 'center', gap: 6, width: 84 }} accessibilityLabel={b.label}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentSoft, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}><Icon name="badge" size={26} color={colors.accent} /></View>
          <Text variant="label" weight={600} style={{ textAlign: 'center' }} numberOfLines={2}>{b.label}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
