import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView from 'react-native-maps';

import { Icon } from '@/components/ui';
import { colors, radius } from '@/theme';

const DELTA = 0.008;

/** Move the map under a fixed centre pin to choose the exact spot. */
export function PinPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}) {
  const mapRef = useRef<MapView>(null);
  // Last position reported by the map itself, so we only animate on changes coming from outside
  // (neighbourhood picked, "I'm at the property").
  const fromMap = useRef({ lat, lng });

  useEffect(() => {
    const moved = Math.abs(fromMap.current.lat - lat) > 1e-6 || Math.abs(fromMap.current.lng - lng) > 1e-6;
    if (moved) {
      fromMap.current = { lat, lng };
      mapRef.current?.animateToRegion(
        { latitude: lat, longitude: lng, latitudeDelta: DELTA, longitudeDelta: DELTA },
        400,
      );
    }
  }, [lat, lng]);

  return (
    <View style={styles.wrap}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: DELTA, longitudeDelta: DELTA }}
        onRegionChangeComplete={(r, details) => {
          if (details?.isGesture === false) return;
          fromMap.current = { lat: r.latitude, lng: r.longitude };
          onChange(r.latitude, r.longitude);
        }}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
      />
      <View pointerEvents="none" style={styles.pin}>
        <Icon name="location" size={40} color={colors.brand} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 260, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  pin: { position: 'absolute', left: '50%', top: '50%', marginLeft: -20, marginTop: -40 },
});
