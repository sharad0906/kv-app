import { View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { colors, radius } from '@kv/theme';

export type LatLng = { lat: number; lng: number };
/** Native map pin picker (react-native-maps): tap or drag the marker. */
export function MapPin({ value, onChange, label }: { value: LatLng; onChange: (v: LatLng) => void; label: string }) {
  return (
    <View accessibilityLabel={label} style={{ height: 180, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <MapView style={{ flex: 1 }} region={{ latitude: value.lat, longitude: value.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
        onPress={(e) => onChange({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}>
        <Marker draggable coordinate={{ latitude: value.lat, longitude: value.lng }}
          onDragEnd={(e) => onChange({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })} />
      </MapView>
    </View>
  );
}
