import { useTranslation } from 'react-i18next';
import { Placeholder } from '../../src/components/Placeholder';
export default function Screen() { const { t } = useTranslation(); return <Placeholder name={t('nav.dashboard')} />; }
