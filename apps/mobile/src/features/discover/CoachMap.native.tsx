import MapView, { Marker } from 'react-native-maps';
import { View } from 'react-native';
import { colors, radius } from '@kv/theme';
import type { Schemas } from '@kv/api-client';

/** Map view: one pin per venue; tapping a pin selects the coach (card shown by the screen). */
export function CoachMap({ items, center, onSelect }: { items: Schemas['CoachCard'][]; center: { lat: number; lng: number }; onSelect: (coachId: string) => void }) {
  return (
    <View style={{ height: 320, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <MapView style={{ flex: 1 }} initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.12, longitudeDelta: 0.12 }}>
        {items.flatMap((c) => (c.venuePins ?? []).map((p) => <Marker key={`${c.coachId}-${p.venueId}`} coordinate={{ latitude: p.lat!, longitude: p.lng! }} title={c.displayName} onPress={() => onSelect(c.coachId!)} />))}
      </MapView>
    </View>
  );
}
