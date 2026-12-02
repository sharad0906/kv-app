import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Field, Text, toast } from '@kv/ui';
import { useReport } from '../../api/reviews';
import { errorCode } from '../../lib/api';

export type ReportTarget = { targetType: 'REVIEW' | 'CHAT_THREAD' | 'COACH' | 'USER'; targetId: string };
/** Shared report sheet (US-REVIEW-02, US-CHAT-01) */
export function ReportSheet({ target, onClose }: { target?: ReportTarget; onClose: () => void }) {
  const { t } = useTranslation(); const rep = useReport(); const [reason, setReason] = useState('');
  const close = () => { setReason(''); onClose(); };
  return (
    <BottomSheet visible={!!target} onClose={close} title={t('report.title')} closeLabel={t('common.close')}>
      <Text variant="sm">{t('report.body')}</Text>
      <Field label={t('report.reason')} value={reason} onChangeText={setReason} multiline maxLength={500} />
      <Button variant="accent" title={t('report.send')} disabled={reason.trim().length < 3} loading={rep.isPending}
        onPress={() => rep.mutate({ ...target!, reason: reason.trim() }, { onSuccess: () => { toast(t('report.sent'), 'success'); close(); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
    </BottomSheet>
  );
}
