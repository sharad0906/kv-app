import { RoleTabs, COACH_TABS } from '../../src/components/RoleTabs';
export default function CoachLayout() { return <RoleTabs tabs={COACH_TABS} requires={['COACH']} />; }
