import { useState } from 'react';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@kv/i18n';
import { Screen } from '../../src/components/Screen';
import { AgeQuestion } from '../../src/features/onboarding/AgeQuestion';
import { useAgeCheck } from '../../src/api/teen';
import { errorCode } from '../../src/lib/api';

/** After OTP: "Are you 18 or older?" (POST /me/age-check) then adult -> role, teen -> teen details. */
export default function Age() {
  const { t } = useTranslation(); const check = useAgeCheck(); const [err, setErr] = useState<string | undefined>();
  return (
    <Screen>
      <AgeQuestion loading={check.isPending} error={err} onResult={async (r) => {
        setErr(undefined);
        if (r === 'teen') { router.replace('/onboarding/teen'); return; }
        try { await check.mutateAsync({ over18: true }); router.replace('/onboarding/role'); } catch (e) { setErr(errorMessage(errorCode(e), t)); }
      }} />
    </Screen>
  );
}
