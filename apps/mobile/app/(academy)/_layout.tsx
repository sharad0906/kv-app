import { ACADEMY_TABS, RoleTabs } from '../../src/components/RoleTabs';
export default function AcademyLayout() { return <RoleTabs tabs={ACADEMY_TABS} requires={['ACADEMY_ADMIN']} />; }
