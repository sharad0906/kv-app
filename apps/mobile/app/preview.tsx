// Design-system preview (Storybook substitute): /preview
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@kv/theme';
import {
  Avatar, BottomNav, BottomSheet, Button, Card, Checkbox, Chip, CoachCard, EmptyState, ErrorState, Field, Pill, Radio, SegmentedControl,
  Skeleton, SkillBar, SportChip, StatTile, Text, toast, Toggle,
} from '@kv/ui';

export default function Preview() {
  const [seg, setSeg] = useState('a'); const [tg, setTg] = useState(true); const [cb, setCb] = useState(true); const [sheet, setSheet] = useState(false);
  const [nav, setNav] = useState('home');
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Text variant="h1">Design system</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}><Button title="Primary" flex /><Button title="Enrol" variant="accent" flex /><Button title="Secondary" variant="secondary" flex /></View>
        <Button title="Loading" loading />
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="All" active /><Chip label="Nearby" /><SportChip label="Volleyball" color="#1747D1" active /><SportChip label="Cricket" color="#0B1F3A" /></View>
        <View style={{ flexDirection: 'row', gap: 8 }}><Pill label="Verified" tone="green" /><Pill label="Trial" tone="blue" /><Pill label="₹1,200/mo" tone="orange" /><Pill label="Pending" tone="yellow" /></View>
        <CoachCard name="Ravi Kumar" verified headline="Setter & serve specialist · 12 yrs" areaLine="Kadavanthra, Kochi · 2.1 km" rating={4.8} reviewCount={126} scoreLabel="Score 862" feeLabel="₹2,500/mo" availabilityLine="4 seats left in Evening Advanced" />
        <View style={{ flexDirection: 'row', gap: 8 }}><StatTile label="Rating" value="4.8" sub="126 reviews" /><StatTile label="Earned" value="₹1,42,500" /></View>
        <Card style={{ gap: 10 }}><SkillBar label="Serve" value={8} highlight /><SkillBar label="Block" value={6} /></Card>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Avatar name="Sneha Menon" size="sm" /><Avatar name="Arjun Joseph" /><Avatar name="Ananya S" size="lg" /><Avatar name="Ravi Kumar" size="xl" /></View>
        <SegmentedControl value={seg} onChange={setSeg} options={[{ value: 'a', label: 'Overall' }, { value: 'b', label: 'Skill' }]} />
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}><Toggle label="Notifications" value={tg} onChange={setTg} /><Radio label="Option" selected={tg} onPress={() => setTg(!tg)} /><Checkbox label="Agree" checked={cb} onChange={setCb} /></View>
        <Field label="Mobile number" prefix="+91" placeholder="98765 43210" keyboardType="number-pad" />
        <Field label="Name" error="Required" />
        <Card style={{ gap: 8 }}><Skeleton height={18} width="60%" /><Skeleton height={12} /></Card>
        <EmptyState title="No sessions yet" body="Book a trial to get started" actionLabel="Discover coaches" onAction={() => {}} />
        <ErrorState message="Something went wrong." retryLabel="Retry" onRetry={() => {}} />
        <View style={{ flexDirection: 'row', gap: 8 }}><Button compact variant="secondary" title="Toast" onPress={() => toast('Thanks, we\'ll let you know', 'success')} /><Button compact variant="secondary" title="Sheet" onPress={() => setSheet(true)} /></View>
        <BottomNav active={nav} onSelect={setNav} items={[{ key: 'home', label: 'Home', icon: 'home' }, { key: 'discover', label: 'Discover', icon: 'search' }, { key: 'sessions', label: 'Sessions', icon: 'calendar' }, { key: 'rankings', label: 'Rankings', icon: 'trophy' }, { key: 'profile', label: 'Profile', icon: 'user' }]} />
      </ScrollView>
      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Filters"><Text>Sheet content</Text><Button title="Done" onPress={() => setSheet(false)} /></BottomSheet>
    </SafeAreaView>
  );
}
