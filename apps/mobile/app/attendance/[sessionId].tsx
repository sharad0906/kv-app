import { useTranslation } from 'react-i18next';
import { Placeholder } from '../../src/components/Placeholder';
/** Lands with FE-31 (S19 roster / QR); placeholder keeps S08 actions valid. */
export default function Page() { const { t } = useTranslation(); return <Placeholder name={t('dash.attendance')} />; }
