import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { colors, shadow } from '@/theme';

import { Icon, type IconName } from './Icon';

export function IconButton({
  name,
  onPress,
  color = colors.text,
  background = colors.background,
  size = 40,
  floating,
  accessibilityLabel,
  style,
  testID,
}: {
  name: IconName;
  onPress?: () => void;
  color?: string;
  background?: string;
  size?: number;
  floating?: boolean;
  accessibilityLabel: string;
  style?: ViewStyle;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        floating && shadow.card,
        pressed && { opacity: 0.7 },
        style,
      ]}>
      <Icon name={name} size={size * 0.5} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
