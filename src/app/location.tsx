import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { useCities } from '@/features/location/api';
import { useLocateMe } from '@/features/location/useLocateMe';
import { useLocationStore } from '@/stores/location';
import { colors, spacing } from '@/theme';

export default function LocationScreen() {
  const { t } = useTranslation();
  const { data: cities = [] } = useCities();
  const origin = useLocationStore((s) => s.origin);
  const status = useLocationStore((s) => s.status);
  const setOrigin = useLocationStore((s) => s.setOrigin);
  const locate = useLocateMe();

  return (
    <FlatList
      style={styles.list}
      data={cities}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <View style={styles.header}>
          <Pressable
            testID="use-my-location"
            style={styles.row}
            onPress={async () => {
              if (await locate()) router.back();
            }}>
            <View style={[styles.icon, { backgroundColor: colors.brandSoft }]}>
              <Icon name="navigate" size={18} color={colors.brand} />
            </View>
            <Text variant="bodyStrong" color={colors.brand}>
              {status === 'locating' ? t('home.locating') : t('location.useMyLocation')}
            </Text>
          </Pressable>
          {status === 'denied' ? (
            <Text variant="small" muted>
              {t('location.permissionDenied')}
            </Text>
          ) : null}
          <Text variant="subheading" style={styles.title}>
            {t('location.cities')}
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const selected = origin.source === 'city' && origin.cityId === item.id;
        return (
          <Pressable
            style={styles.row}
            onPress={() => {
              setOrigin({ lat: item.lat, lng: item.lng, label: item.name, cityId: item.id, source: 'city' });
              router.back();
            }}>
            <View style={styles.icon}>
              <Icon name="business-outline" size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{item.name}</Text>
              <Text variant="small" muted>
                {item.region}
              </Text>
            </View>
            {selected ? <Icon name="checkmark" size={20} color={colors.brand} /> : null}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: 0, gap: spacing.sm },
  title: { marginTop: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
