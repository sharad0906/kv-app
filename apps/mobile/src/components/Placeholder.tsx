import { useTranslation } from 'react-i18next';
import { EmptyState } from '@kv/ui';
import { Screen } from './Screen';

/** Stand-in for tabs built in later tickets. */
export function Placeholder({ name }: { name: string }) {
  const { t } = useTranslation();
  return <Screen><EmptyState title={name} body={t('tabs.placeholder', { name })} /></Screen>;
}
