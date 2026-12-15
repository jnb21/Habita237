import { StyleSheet, View } from 'react-native';
import MapView, { Circle } from 'react-native-maps';

import { colors, radius } from '@/theme';

/** Approximate area (a circle, not the exact door) to protect the owner's privacy. */
export function LocationPreview({ lat, lng }: { lat: number; lng: number }) {
  return (
    <View style={styles.wrap}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: 0.015, longitudeDelta: 0.015 }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        liteMode
        toolbarEnabled={false}>
        <Circle
          center={{ latitude: lat, longitude: lng }}
          radius={300}
          fillColor="rgba(11,110,79,0.18)"
          strokeColor={colors.brand}
          strokeWidth={2}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 180, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
});
