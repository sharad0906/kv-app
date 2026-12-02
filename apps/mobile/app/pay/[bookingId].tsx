import { useTranslation } from 'react-i18next';
import { Placeholder } from '../../src/components/Placeholder';
/** Payment for HELD bookings lands in FE-23. */
export default function Pay() { const { t } = useTranslation(); return <Placeholder name={t('trial.held')} />; }
