import { useTranslation } from 'react-i18next';
import { Placeholder } from '../src/components/Placeholder';
/** QR scan lands with FE-31; placeholder keeps S18 "Check in" valid. */
export default function CheckIn() { const { t } = useTranslation(); return <Placeholder name={t('sess.checkIn')} />; }
