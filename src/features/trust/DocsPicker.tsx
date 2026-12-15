import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Icon } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

const MAX_DOCS = 5;

/** Pick up to 5 document photos (ID card, RCCM, mandate…) from the camera or the library. */
export function DocsPicker({ uris, onChange }: { uris: string[]; onChange: (uris: string[]) => void }) {
  const { t } = useTranslation();
  const remaining = MAX_DOCS - uris.length;

  const add = async (source: 'camera' | 'library') => {
    let result: ImagePicker.ImagePickerResult;
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return;
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 1,
      });
    }
    if (!result.canceled) onChange([...uris, ...result.assets.slice(0, remaining).map((a) => a.uri)]);
  };

  return (
    <View style={styles.wrap}>
      {uris.length ? (
        <View style={styles.grid}>
          {uris.map((uri, i) => (
            <View key={uri} style={styles.tile}>
              <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('publish.removePhoto')}
                hitSlop={8}
                onPress={() => onChange(uris.filter((_, j) => j !== i))}
                style={styles.remove}>
                <Icon name="close" size={14} color={colors.textInverse} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {remaining > 0 ? (
        <View style={styles.row}>
          <Button
            title={t('verification.addDocument')}
            icon="document-attach-outline"
            variant="secondary"
            onPress={() => add('library')}
            style={styles.flex}
          />
          <Button
            title={t('publish.takePhoto')}
            icon="camera-outline"
            variant="secondary"
            onPress={() => add('camera')}
            style={styles.flex}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  remove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
