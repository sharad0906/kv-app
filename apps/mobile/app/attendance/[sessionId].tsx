import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, Button, Card, EmptyState, ErrorState, Icon, Pill, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { replayQueue, useRoster, useSaveAttendance } from '../../src/api/attendance';
import { readQueue } from '../../src/lib/offlineQueue';
import { counts, effective, markAll, sortRoster, STATUS_ORDER, toEntries, type Status } from '../../src/features/attendance/util';
import { istTimeLabel } from '../../src/lib/time';
import { errorCode } from '../../src/lib/api';

const TONE: Record<Status, { bg: string; fg: string }> = { PRESENT: { bg: colors.success, fg: '#fff' }, ABSENT: { bg: colors.danger, fg: '#fff' }, EXCUSED: { bg: colors.warning, fg: '#fff' } };
const SHORT: Record<Status, string> = { PRESENT: 'P', ABSENT: 'A', EXCUSED: 'E' };

/** S19 Attendance roster (US-ATT-01): P/A/E toggles, mark all present, offline queue with idempotent replay */
export default function Roster() {
  const { t } = useTranslation(); const qc = useQueryClient(); const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const roster = useRoster(sessionId); const save = useSaveAttendance(sessionId); const [edits, setEdits] = useState<Record<string, Status>>({}); const [pending, setPending] = useState(0);
  const entries = sortRoster(roster.data?.entries ?? []); const open = roster.data?.windowOpen !== false; const c = counts(entries, edits); const dirty = toEntries(entries, edits);

  const sync = useCallback(async () => {
    if (!(await readQueue()).length) { setPending(0); return; }
    const r = await replayQueue(); setPending(r.left.length);
    if (r.sent.length) { toast(t('att.synced', { n: r.sent.length }), 'success'); void qc.invalidateQueries({ queryKey: ['roster'] }); }
    if (r.dropped.length) toast(t('att.dropped', { n: r.dropped.length }), 'error');
  }, [qc, t]);
  useEffect(() => { void readQueue().then((q) => setPending(q.length)); void sync(); const id = setInterval(() => { void sync(); }, 15_000); return () => clearInterval(id); }, [sync]);

  const onSave = () => save.mutate(dirty, {
    onSuccess: (r) => { setEdits({}); if (r.kind === 'queued') { setPending((n) => n + 1); toast(t('att.queued'), 'info'); } else toast(t('att.saved'), 'success'); },
    onError: (e) => toast(errorCode(e) === 'ATTENDANCE_WINDOW_CLOSED' ? t('att.windowClosed') : errorMessage(errorCode(e), t), 'error'),
  });
  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/dashboard'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
      <View style={{ flex: 1 }}><Text variant="h2" numberOfLines={1}>{roster.data?.session?.title ?? t('dash.attendance')}</Text>{roster.data?.session?.startsAt ? <Text variant="xs" color={colors.muted}>{istTimeLabel(roster.data.session.startsAt)}–{istTimeLabel(roster.data.session.endsAt!)}</Text> : null}</View>
    </View>
  );
  if (roster.isLoading) return <Screen>{head}{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={64} round={16} />)}</Screen>;
  if (roster.isError) return <Screen>{head}<ErrorState message={errorMessage(errorCode(roster.error), t)} retryLabel={t('common.retry')} onRetry={() => { void roster.refetch(); }} /></Screen>;
  return (
    <Screen footer={open ? <Button flex title={dirty.length ? t('att.save', { n: dirty.length }) : t('common.save')} testID="att-save" loading={save.isPending} disabled={!dirty.length} onPress={onSave} /> : undefined}>
      {head}
      {pending > 0 ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.warningSoft, borderRadius: 12, padding: 12 }} testID="att-offline"><Icon name="clock" size={16} color="#B45309" /><Text variant="xs" weight={600} color="#92400E" style={{ flex: 1 }}>{t('att.offline', { n: pending })}</Text></View> : null}
      {!open ? <Text variant="sm" weight={600} color={colors.warning}>{t('att.windowClosed')}</Text> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="xs" weight={600} color={colors.muted} testID="att-counts">{t('att.counts', { p: c.PRESENT, a: c.ABSENT, e: c.EXCUSED, u: c.unmarked })}</Text>
        {open ? <Button compact variant="secondary" title={t('att.markAll')} onPress={() => setEdits(markAll(entries))} /> : null}
      </View>
      {!entries.length ? <EmptyState icon="users" title={t('att.empty')} /> : entries.map((e) => {
        const cur = effective(e, edits);
        return (
          <Card key={e.playerId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: e.isTrial ? colors.accent : colors.border, backgroundColor: e.isTrial ? colors.accentSoft : colors.card }} accessibilityLabel={e.displayName}>
            <Avatar name={e.displayName ?? ''} size="sm" />
            <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Text weight={700} numberOfLines={1} style={{ flexShrink: 1 }}>{e.displayName}</Text>{e.isTrial ? <Pill tone="orange" label={t('dash.trial')} /> : null}</View><Text variant="label" color={colors.muted}>{e.age != null ? t('stud.age', { n: e.age }) : ''}{e.source === 'QR' ? ` · ${t('att.viaQr')}` : ''}</Text></View>
            <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup">
              {STATUS_ORDER.map((s) => (
                <Pressable key={s} disabled={!open} onPress={() => setEdits((x) => ({ ...x, [e.playerId!]: s }))} accessibilityRole="radio" accessibilityState={{ selected: cur === s }} accessibilityLabel={`${e.displayName} ${t(`sess.${s.toLowerCase()}`)}`}
                  style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: cur === s ? TONE[s].bg : colors.card, borderWidth: 1, borderColor: cur === s ? TONE[s].bg : colors.border, opacity: open ? 1 : 0.5 }}>
                  <Text weight={800} color={cur === s ? TONE[s].fg : colors.muted}>{SHORT[s]}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
