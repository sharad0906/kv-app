import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Avatar, Chip, Field, Text, toast } from '@kv/ui';
import { useSaveProfile } from '../../api/coach';
import { errorCode } from '../../lib/api';
import { pickImage, uploadFile, validateFile } from '../../lib/upload';
import { ChipRow, Label, WizardShell } from './Shell';

export const LANGUAGES = ['English', 'Hindi', 'Malayalam', 'Tamil', 'Kannada', 'Telugu', 'Marathi', 'Bengali'];
export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const basicsSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  bio: z.string().trim().min(80).max(1000),
  languages: z.array(z.string()).min(1),
  gstin: z.string().trim().refine((v) => v === '' || GSTIN_RE.test(v.toUpperCase())),
});
type Form = z.infer<typeof basicsSchema>;

/** Step 1: photo, name, bio, languages (US-COACH-01) */
export function StepBasics({ self }: { self: Schemas['CoachSelf'] | null }) {
  const { t } = useTranslation();
  const save = useSaveProfile(!!self);
  const [photoKey, setPhotoKey] = useState<string | undefined>();
  const [photoUri, setPhotoUri] = useState<string | undefined>(self?.photoUrl ?? undefined);
  const { control, handleSubmit, watch, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(basicsSchema),
    defaultValues: { displayName: self?.displayName ?? '', bio: self?.bio ?? '', languages: self?.languages ?? [], gstin: '' },
  });
  const bio = watch('bio');
  const choosePhoto = async () => {
    const f = await pickImage(); if (!f) return;
    const bad = validateFile(f); if (bad) { toast(t(`coach.cred.${bad}`), 'error'); return; }
    try { setPhotoKey(await uploadFile('AVATAR', f)); setPhotoUri(f.uri); } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const submit = handleSubmit(async (v) => {
    try {
      await save.mutateAsync({ displayName: v.displayName, bio: v.bio, languages: v.languages, ...(photoKey ? { photoKey } : {}), ...(v.gstin ? { gstin: v.gstin.toUpperCase() } : {}) });
      router.push('/coach-onboarding/2');
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  });
  return (
    <WizardShell step={1} pct={self?.completenessPct} onNext={() => void submit()} nextLoading={save.isPending} nextDisabled={!photoUri}>
      <Pressable onPress={choosePhoto} accessibilityRole="button" accessibilityLabel={photoUri ? t('coach.basics.changePhoto') : t('coach.basics.photo')} style={{ alignItems: 'center', gap: 8, minHeight: 44 }}>
        {photoUri ? <Image source={{ uri: photoUri }} style={{ width: 72, height: 72, borderRadius: 36 }} /> : <Avatar name={self?.displayName || 'KV'} size="xl" />}
        <Text variant="sm" weight={700} color={colors.primary}>{photoUri ? t('coach.basics.changePhoto') : t('coach.basics.photo')}</Text>
      </Pressable>
      <Controller control={control} name="displayName" render={({ field }) => <Field label={t('coach.basics.name')} value={field.value} onChangeText={field.onChange} maxLength={60} error={errors.displayName ? t('errors.VALIDATION_FAILED') : undefined} />} />
      <Controller control={control} name="bio" render={({ field }) => (
        <View style={{ gap: 4 }}>
          <Field label={t('coach.basics.bio')} value={field.value} onChangeText={field.onChange} multiline maxLength={1000} style={{ minHeight: 96, textAlignVertical: 'top' }} error={errors.bio ? t('coach.basics.bioShort') : undefined} />
          <Text variant="label" color={colors.muted} style={{ textAlign: 'right' }}>{t('coach.basics.bioCount', { n: bio.length })}</Text>
        </View>
      )} />
      <Label>{t('coach.basics.languages')}</Label>
      <Controller control={control} name="languages" render={({ field }) => (
        <ChipRow>{LANGUAGES.map((l) => <Chip key={l} label={l} active={field.value.includes(l)} onPress={() => field.onChange(field.value.includes(l) ? field.value.filter((x) => x !== l) : [...field.value, l])} />)}</ChipRow>
      )} />
      {errors.languages ? <Text variant="xs" color={colors.danger}>{t('errors.VALIDATION_FAILED')}</Text> : null}
      <Controller control={control} name="gstin" render={({ field }) => <Field label={t('coach.basics.gstin')} value={field.value} onChangeText={field.onChange} autoCapitalize="characters" maxLength={15} error={errors.gstin ? t('errors.VALIDATION_FAILED') : undefined} />} />
    </WizardShell>
  );
}
