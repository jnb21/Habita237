import { useTranslation } from 'react-i18next';
import { Text as RNText } from 'react-native';

import { Text } from '@/components/ui';
import { formatXAF } from '@/lib/format';
import { colors, type FontVariant } from '@/theme';

import { primaryPrice, type StayType } from '../types';

export function PriceText({
  listing,
  prefer,
  variant = 'bodyStrong',
}: {
  listing: { price_night: number | null; price_month: number | null; stay_types: StayType[] };
  prefer?: 'night' | 'month' | null;
  variant?: FontVariant;
}) {
  const { t } = useTranslation();
  const price = primaryPrice(listing, prefer);
  if (!price) return null;
  return (
    <Text variant={variant}>
      {formatXAF(price.amount)}
      <RNText style={{ color: colors.textMuted, fontWeight: '400' }}>
        {' '}
        {price.unit === 'night' ? t('common.perNight') : t('common.perMonth')}
      </RNText>
    </Text>
  );
}
