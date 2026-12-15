import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui';
import { useUnreadCount } from '@/features/chat/hooks';
import { colors } from '@/theme';

function tabIcon(name: IconName, focusedName: IconName) {
  // eslint-disable-next-line react/display-name
  return ({ focused, color }: { focused: boolean; color: unknown }) => (
    <Icon
      name={focused ? focusedName : name}
      size={24}
      color={typeof color === 'string' ? color : colors.text}
    />
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const unread = useUnreadCount();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
        tabBarStyle: {
          height: 58 + insets.bottom,
          paddingTop: 4,
          borderTopColor: colors.border,
          backgroundColor: colors.background,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: tabIcon('home-outline', 'home'),
          tabBarButtonTestID: 'tab-home',
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t('tabs.map'),
          tabBarIcon: tabIcon('map-outline', 'map'),
          tabBarButtonTestID: 'tab-map',
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: t('tabs.saved'),
          tabBarIcon: tabIcon('heart-outline', 'heart'),
          tabBarButtonTestID: 'tab-saved',
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: t('tabs.messages'),
          tabBarIcon: tabIcon('chatbubble-outline', 'chatbubble'),
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger },
          tabBarButtonTestID: 'tab-messages',
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('tabs.account'),
          tabBarIcon: tabIcon('person-circle-outline', 'person-circle'),
          tabBarButtonTestID: 'tab-account',
        }}
      />
    </Tabs>
  );
}
