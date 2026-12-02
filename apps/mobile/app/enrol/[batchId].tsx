import { useTranslation } from 'react-i18next';
import { Placeholder } from '../../src/components/Placeholder';
/** S05 lands in FE-23; placeholder keeps S04 links valid. */
export default function Enrol() { const { t } = useTranslation(); return <Placeholder name={t('coachp.enrol')} />; }
