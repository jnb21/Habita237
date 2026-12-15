import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { LEGAL, type LegalDoc } from '@/features/legal/content';
import { useAppLanguage } from '@/lib/i18n';
import { spacing } from '@/theme';

export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const lang = useAppLanguage();
  const text = LEGAL[lang][(doc === 'terms' ? 'terms' : 'privacy') as LegalDoc];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: text.title }} />
      <Text variant="small" muted>
        {text.updated}
      </Text>
      {text.sections.map((s) => (
        <View key={s.heading} style={styles.section}>
          <Text variant="subheading">{s.heading}</Text>
          <Text variant="body">{s.body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  section: { gap: spacing.xs },
});
