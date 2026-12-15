import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { useAppLanguage } from '@/lib/i18n';

import { PricePin } from './PricePin';
import type { ListingsMapHandle, ListingsMapProps } from './types';

/**
 * Native map (Apple Maps on iOS, Google Maps on Android) with price pins.
 * Custom marker views are re-rendered briefly when they change, then frozen for smooth panning.
 */
export const ListingsMap = forwardRef<ListingsMapHandle, ListingsMapProps>(function ListingsMap(
  { listings, selectedId, initialRegion, onSelect, onRegionChangeComplete, showsUserLocation },
  ref,
) {
  const lang = useAppLanguage();
  const mapRef = useRef<MapView>(null);
  const [tracksChanges, setTracksChanges] = useState(true);

  useEffect(() => {
    setTracksChanges(true);
    const timer = setTimeout(() => setTracksChanges(false), 600);
    return () => clearTimeout(timer);
  }, [listings, selectedId, lang]);

  useImperativeHandle(ref, () => ({
    focus: (lat, lng) =>
      mapRef.current?.animateCamera({ center: { latitude: lat, longitude: lng } }, { duration: 350 }),
    recenter: (region) => mapRef.current?.animateToRegion(region, 400),
  }));

  return (
    <MapView
      ref={mapRef}
      testID="listings-map"
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      onRegionChangeComplete={(region) => onRegionChangeComplete(region)}
      showsUserLocation={showsUserLocation}
      showsMyLocationButton={false}
      toolbarEnabled={false}
      moveOnMarkerPress={false}
      showsPointsOfInterests={false}>
      {listings.map((l) => (
        <Marker
          key={l.id}
          identifier={l.id}
          coordinate={{ latitude: l.lat, longitude: l.lng }}
          onPress={() => onSelect(l.id)}
          tracksViewChanges={tracksChanges}
          zIndex={l.id === selectedId ? 10 : 1}>
          <PricePin listing={l} selected={l.id === selectedId} lang={lang} />
        </Marker>
      ))}
    </MapView>
  );
});
