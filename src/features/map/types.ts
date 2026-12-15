import type { ListingCard } from '@/features/listings/types';

export type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export type ListingsMapProps = {
  listings: ListingCard[];
  selectedId: string | null;
  initialRegion: MapRegion;
  onSelect: (id: string) => void;
  onRegionChangeComplete: (region: MapRegion) => void;
  showsUserLocation?: boolean;
};

export type ListingsMapHandle = {
  focus: (lat: number, lng: number) => void;
  recenter: (region: MapRegion) => void;
};
