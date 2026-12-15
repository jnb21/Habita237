import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { colors, font, type FontVariant } from '@/theme';

export type TextProps = RNTextProps & {
  variant?: FontVariant;
  color?: string;
  muted?: boolean;
  center?: boolean;
};

export function Text({ variant = 'body', color, muted, center, style, ...rest }: TextProps) {
  return (
    <RNText
      {...rest}
      style={[
        font[variant],
        { color: color ?? (muted ? colors.textMuted : colors.text) },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}
