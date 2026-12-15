import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, font, radius, spacing } from '@/theme';

import { Text } from './Text';

export type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
  prefix?: string;
};

export const Input = forwardRef<ComponentRef<typeof TextInput>, InputProps>(function Input(
  { label, error, hint, prefix, style, multiline, ...rest },
  ref,
) {
  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="smallStrong" style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View style={[styles.field, multiline && styles.multiline, !!error && styles.fieldError]}>
        {prefix ? (
          <Text variant="bodyStrong" style={styles.prefix}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textSubtle}
          multiline={multiline}
          style={[styles.input, multiline && styles.inputMultiline, style]}
          {...rest}
        />
      </View>
      {error ? (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="small" muted>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { marginBottom: 2 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: spacing.md,
    minHeight: 50,
  },
  multiline: { alignItems: 'flex-start', paddingVertical: spacing.sm },
  fieldError: { borderColor: colors.danger },
  prefix: { marginRight: spacing.sm },
  input: { flex: 1, ...font.body, color: colors.text, paddingVertical: spacing.sm, outlineWidth: 0 },
  inputMultiline: { minHeight: 110, textAlignVertical: 'top' },
});
