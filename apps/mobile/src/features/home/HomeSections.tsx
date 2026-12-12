import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Avatar, Button, Card, ChangeChip, LeaderHeader, RankBadge, GradientBox, Icon, LogoMark, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { countdown, countdownKey } from './countdown';
import { feeLabel } from '../discover/format';
import { greetingPart } from '../dashboard/util';
import { mapsUrl, whenLabel } from '../sessions/util';
import { sportGlyph } from './sport';
import { sportLabel } from '../../lib/sport';

/** Re-render every 30 s so countdowns stay fresh. */
export const useNow = (ms = 30000) => { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; };

export function Hero({ name, unread, sub }: { name: string; unread: number; sub?: string }) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.heroNavy, alignItems: 'center', justifyContent: 'center' }}><LogoMark size={30} /></View>
      <View style={{ flex: 1 }}>
        <Text variant="xs" color={colors.muted} numberOfLines={1}>{sub ?? t(`dash.${greetingPart()}`)}</Text>
        <Text size={20} weight={800} numberOfLines={1} testID="home-greeting">{t('home.hi', { name })}</Text>
      </View>
      <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={t('notif.bell', { n: unread })} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="bell" size={20} color={colors.ink} />{unread > 0 ? <View style={{ position: 'absolute', top: 9, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.card }} /> : null}
      </Pressable>
    </View>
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
      <Text size={18} weight={800} accessibilityRole="header">{title}</Text>
      {action ? <Pressable onPress={onAction} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={800} color={colors.primary}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function StatRow({ items }: { items: { label: string; value: string; sub?: string; icon: 'calendar' | 'trophy' | 'badge'; tone: string; locked?: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map((i) => (
        <Card key={i.label} style={{ flex: 1, padding: 12, gap: 4 }} accessibilityLabel={`${i.label} ${i.value}`}>
          <View style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: i.tone }} />
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: i.tone, alignItems: 'center', justifyContent: 'center' }}><Icon name={i.icon} size={16} color="#fff" /></View>
          {i.locked ? <View style={{ minHeight: 52, gap: 2 }} testID="stat-locked"><Icon name="lock" size={16} color={colors.muted} /><Text variant="label" weight={700} color={colors.muted}>{i.locked}</Text></View> : <Text size={30} weight={800} color={i.tone} style={{ lineHeight: 36 }}>{i.value}</Text>}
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
              <View style={{ flex: 1 }}><Text weight={700} numberOfLines={1}>{c.displayName}</Text><Text variant="label" color={colors.muted} numberOfLines={1}>{sportLabel(c.sportCode, t)}{c.distanceKm != null ? ` · ${t('disc.km', { n: c.distanceKm })}` : ''}</Text></View>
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

export function BoardTeaser({ rows, me }: { rows: Schemas['LeaderboardEntry'][]; me?: Schemas['LeaderboardEntry'] | null }) {
  const { t } = useTranslation();
  const pinned = me && !rows.some((r) => r.entityId === me.entityId) ? me : null;
    const Row = ({ r, pin }: { r: Schemas['LeaderboardEntry']; pin?: boolean }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 8, backgroundColor: r.isMe || pin ? colors.primarySoft : undefined, borderWidth: r.isMe || pin ? 1 : 0, borderColor: colors.primary, borderRadius: 12, borderBottomWidth: r.isMe || pin ? 1 : 1, borderBottomColor: r.isMe || pin ? colors.primary : colors.hairline }} testID={pin ? 'board-me' : undefined}>
      <View style={{ width: 48 }}><RankBadge rank={r.rank} me={pin || r.isMe} /></View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar name={r.displayName ?? ''} uri={r.avatarUrl} size={36} /><Text weight={r.isMe || pin ? 700 : 500} style={{ flex: 1 }} numberOfLines={1}>{r.displayName}</Text></View>
      <Text weight={600} style={{ minWidth: 52, textAlign: 'right' }}>{r.score}</Text>
      <View style={{ width: 84, alignItems: 'flex-end' }}><ChangeChip value={r.ratingChange ?? r.rankChange} /></View>
    </View>
  );
  return (
    <Card style={{ gap: 2, paddingVertical: 10, paddingHorizontal: 8 }} testID="board-teaser">
      <LeaderHeader player={t('play.colPlayer')} rating={t('lb.rating')} change={t('lb.change')} vsWeek={t('lb.vsWeek')} />
      {rows.map((r) => <Row key={r.entityId} r={r} />)}
      {pinned ? <Row r={pinned} pin /> : null}
    </Card>
  );
}

export function Badges({ items, locked }: { items: { code?: string; label?: string }[]; locked?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
      {items.map((b) => (
        <View key={b.code} style={{ alignItems: 'center', gap: 6, width: 84 }} accessibilityLabel={b.label}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: locked ? colors.subtle : colors.accentSoft, borderWidth: 2, borderColor: locked ? colors.border : colors.accent, alignItems: 'center', justifyContent: 'center' }}><Icon name={locked ? 'lock' : 'badge'} size={26} color={locked ? colors.muted : colors.accent} /></View>
          <Text variant="label" weight={600} style={{ textAlign: 'center' }} numberOfLines={2}>{b.label}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

export type QuickAction = { key: string; label: string; icon: 'calendar' | 'qr' | 'search' | 'share'; tone: string; dark?: boolean; onPress: () => void };
/** Quick-actions row: book trial, check in, find coach, invite */
export function QuickActions({ items }: { items: QuickAction[] }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} testID="quick-actions">
      {items.map((a) => (
        <Pressable key={a.key} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={a.label} style={{ alignItems: 'center', gap: 6, width: 80, minHeight: 44 }}>
          <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: a.tone, alignItems: 'center', justifyContent: 'center' }}><Icon name={a.icon} size={24} color={a.dark ? colors.primary : '#fff'} /></View>
          <Text variant="label" weight={700} style={{ textAlign: 'center' }} numberOfLines={2}>{a.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}



/** First-run hero for users with nothing booked yet */
export function FirstCoachHero({ title, body, cta, onCta }: { title: string; body: string; cta: string; onCta: () => void }) {
  return (
    <GradientBox radius={20} style={{ padding: 18, gap: 10 }} >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 6 }}><Text size={20} weight={800} color="#fff" testID="first-hero">{title}</Text><Text variant="sm" color="#DCE6F8">{body}</Text></View>
        <LogoMark size={64} />
      </View>
      <Button variant="accent" title={cta} onPress={onCta} />
    </GradientBox>
  );
}

export function Steps({ items }: { items: { title: string; body: string }[] }) {
  return (
    <Card style={{ gap: 12 }} testID="how-it-works">
      {items.map((x, i) => (
        <View key={x.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Text weight={800} color="#fff">{i + 1}</Text></View>
          <View style={{ flex: 1 }}><Text weight={700}>{x.title}</Text><Text variant="xs" color={colors.muted}>{x.body}</Text></View>
        </View>
      ))}
    </Card>
  );
}

/** Popular batches: derived from recommended coaches' open batches */
export function PopularBatches({ items }: { items: Schemas['CoachCard'][] }) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 8 }} testID="popular-batches">
      {items.filter((c) => c.availabilityLine).slice(0, 3).map((c) => (
        <Pressable key={c.coachId} onPress={() => router.push(`/coaches/${c.coachId}`)} accessibilityRole="button" accessibilityLabel={`${c.displayName}. ${c.availabilityLine}`}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={c.displayName ?? ''} uri={c.photoUrl} />
            <View style={{ flex: 1 }}><Text weight={700} numberOfLines={1}>{c.availabilityLine}</Text><Text variant="xs" color={colors.muted} numberOfLines={1}>{c.displayName} · {sportLabel(c.sportCode, t)}</Text></View>
            <Text weight={800} color={colors.muted}>›</Text>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}

const SPORT_TONE = '#DCE6F8';
const Line = ({ icon, text }: { icon: 'pin' | 'user' | 'users' | 'calendar'; text?: string }) => text ? (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name={icon} size={16} color={SPORT_TONE} /><Text variant="sm" color="#fff" style={{ flex: 1 }} numberOfLines={1}>{text}</Text></View>
) : null;
const ActionPill = ({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: primary ? colors.accent : '#fff' }}>
    <Text variant="sm" weight={700} color={colors.navy}>{label}</Text>
  </Pressable>
);

/** One session card: sport icon, kind tag, countdown (first card), date/time, venue/coach/player lines, compact pill actions. No Pressable nests another. */
export function SessionCard({ s, now, width, first, sportName, showPlayer, onDirections, onCheckIn, onChat }: { s: Schemas['StudentSession']; now: number; width: number; first?: boolean; sportName?: string; showPlayer?: boolean; onDirections?: () => void; onCheckIn?: () => void; onChat?: () => void }) {
  const { t } = useTranslation(); const x = s.session; const c = first ? countdown(x?.startsAt, now, x?.endsAt) : null;
  return (
    <GradientBox radius={20} style={{ padding: 16, gap: 10, width }} testID={first ? 'next-session' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={sportName ?? x?.sportCode}><Text size={22}>{sportGlyph(x?.sportCode)}</Text></View>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}><Text variant="xs" weight={700} color="#fff">{x?.kind === 'ONE_ON_ONE' ? t('home.oneOnOne') : t('home.batch')}</Text></View>
        <View style={{ flex: 1 }} />
        {c ? <View style={{ backgroundColor: c.kind === 'now' ? colors.success : colors.accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}><Text variant="xs" weight={800} color={c.kind === 'now' ? '#fff' : colors.navy} testID="countdown">{t(countdownKey(c), { m: c.m, h: c.h, d: c.d })}</Text></View> : null}
      </View>
      <Text weight={800} color="#fff" size={19} numberOfLines={2}>{x?.kind === 'ONE_ON_ONE' ? t('home.sportWith', { sport: sportName ?? x?.sportCode, coach: s.coach?.displayName ?? '' }) : s.coach?.displayName ? t('home.titleWith', { title: x?.title, coach: s.coach.displayName }) : x?.title}</Text>
      <Line icon="calendar" text={x?.startsAt ? whenLabel(x.startsAt) : ''} />
      <Line icon="pin" text={x?.venue?.name} />
      {showPlayer && s.player?.displayName ? <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }} testID="player-chip"><Icon name="users" size={14} color="#fff" /><Text variant="xs" weight={700} color="#fff">{s.player.displayName}</Text></View> : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
        {onCheckIn ? <ActionPill primary label={t('sess.checkIn')} onPress={onCheckIn} /> : null}
        {onDirections ? <ActionPill label={t('sess.directions')} onPress={onDirections} /> : null}
        {onChat ? <ActionPill label={t('home.chatCoach')} onPress={onChat} /> : null}
      </View>
    </GradientBox>
  );
}

/** Swipe carousel with snap paging, page dots and an "n of m" counter */
export function SessionPager({ cards, now, chip, showPlayer, sportName, onDirections, onCheckIn, onChat }: { cards: Schemas['StudentSession'][]; now: number; chip?: string; showPlayer?: boolean; sportName?: (code?: string) => string | undefined; onDirections: (s: Schemas['StudentSession']) => void; onCheckIn: (s: Schemas['StudentSession']) => void; onChat: (s: Schemas['StudentSession']) => void }) {
  const { t } = useTranslation(); const { width } = useWindowDimensions(); const [i, setI] = useState(0);
  const w = cards.length > 1 ? Math.min(width, 520) - 32 - 24 : Math.min(width, 520) - 32; const step = w + 12;
  return (
    <View style={{ gap: 10 }} testID="session-carousel">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="h2">{t('home.next')}</Text>
        {cards.length > 1 ? <Text variant="sm" weight={700} color={colors.muted} testID="session-counter">{t('home.nOfM', { n: i + 1, m: cards.length })}</Text> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} snapToAlignment="start" decelerationRate="fast" scrollEventThrottle={32}
        onScroll={(e) => setI(Math.max(0, Math.min(cards.length - 1, Math.round(e.nativeEvent.contentOffset.x / step))))} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
        {cards.map((c, k) => (
          <SessionCard key={`${c.session?.id}-${c.player?.id}`} s={c} now={now} width={w} first={k === 0} sportName={sportName?.(c.session?.sportCode)} showPlayer={showPlayer}
            onDirections={mapsUrl(c.session?.venue?.lat, c.session?.venue?.lng) ? () => onDirections(c) : undefined} onCheckIn={c.canCheckIn && c.session?.startsAt && new Date(c.session.startsAt).toDateString() === new Date(now).toDateString() ? () => onCheckIn(c) : undefined} onChat={c.coach?.id ? () => onChat(c) : undefined} />
        ))}
      </ScrollView>
      {cards.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }} accessibilityElementsHidden>
          {cards.map((c, k) => <View key={`d${c.session?.id}-${k}`} style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: k === i ? colors.primary : colors.border }} />)}
        </View>
      ) : null}
      {chip ? <Text variant="xs" color={colors.muted} testID="last-attended">{chip}</Text> : null}
    </View>
  );
}

/** Enrolled but no session rows yet (or the batch starts later): shows the batch, its weekly slots and the next slot / start date. */
export function EnrolledNoSession({ title, sport, schedule, starts, next }: { title: string; sport?: string; schedule: string; starts?: string | null; next?: string | null }) {
  const { t } = useTranslation();
  return (
    <Card style={{ gap: 6 }} testID="enrolled-card">
      <Text variant="label" weight={700} color={colors.muted}>{t('home.yourBatch')}{sport ? ` · ${sport}` : ''}</Text>
      <Text size={18} weight={800}>{title}</Text>
      <Text weight={700} color={colors.primary}>{starts ? t('home.startsOn', { date: starts }) : next ? t('home.nextSlot', { when: next }) : t('home.noUpcoming')}</Text>
      {schedule ? <Text variant="sm" color={colors.muted}>{schedule}</Text> : null}
    </Card>
  );
}
