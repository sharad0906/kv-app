import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Chip, Field, Icon, Text, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { Screen } from '../../src/components/Screen';
import { REVIEW_TAGS, useCreateReview } from '../../src/api/reviews';
import { errorCode } from '../../src/lib/api';

/** S22 Write a review (US-REVIEW-01). 422 until 4 sessions attended. */
export default function WriteReview() {
  const { t } = useTranslation(); const { enrolmentId } = useLocalSearchParams<{ enrolmentId: string }>(); const create = useCreateReview();
  const [stars, setStars] = useState(0); const [tags, setTags] = useState<Schemas['ReviewTag'][]>([]); const [body, setBody] = useState(''); const [done, setDone] = useState(false);
  const toggle = (g: Schemas['ReviewTag']) => setTags((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]));
  const back = () => (router.canGoBack() ? router.back() : router.replace('/sessions'));
  if (done) return (<Screen><Text variant="h2" testID="review-done">{t('review.thanks')}</Text><Text color={colors.muted}>{t('review.thanksBody')}</Text><Button title={t('common.done')} onPress={back} /></Screen>);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
        <Text variant="h2">{t('review.title')}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setStars(n)} accessibilityRole="radio" accessibilityState={{ selected: stars === n }} accessibilityLabel={t('review.starN', { n })} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Text size={32} color={n <= stars ? colors.accent : colors.border}>★</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{REVIEW_TAGS.map((g) => <Chip key={g} label={t(`review.tag.${g}`)} active={tags.includes(g)} onPress={() => toggle(g)} />)}</View>
      <Field label={t('review.body')} value={body} onChangeText={setBody} multiline maxLength={500} />
      <Text variant="xs" color={colors.muted}>{body.length}/500</Text>
      <Button title={t('review.submit')} disabled={!stars} loading={create.isPending}
        onPress={() => create.mutate({ enrolmentId, stars, tags, body: body.trim() || undefined }, { onSuccess: () => setDone(true), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
    </Screen>
  );
}
