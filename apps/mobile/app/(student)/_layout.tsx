import { RoleTabs, STUDENT_TABS } from '../../src/components/RoleTabs';
export default function StudentLayout() { return <RoleTabs tabs={STUDENT_TABS} requires={['STUDENT', 'PARENT', 'ACADEMY_ADMIN', 'COACH', 'PLATFORM_ADMIN']} />; }
