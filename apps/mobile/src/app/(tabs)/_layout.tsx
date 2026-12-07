import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { TabIcon, type TabName } from '@/features/shell/components/TabIcon';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

const TABS: { name: string; icon: TabName; labelKey: `tabs.${TabName}` }[] = [
  { name: 'index', icon: 'home', labelKey: 'tabs.home' },
  { name: 'discover', icon: 'discover', labelKey: 'tabs.discover' },
  { name: 'quests', icon: 'quests', labelKey: 'tabs.quests' },
  { name: 'profile', icon: 'profile', labelKey: 'tabs.profile' },
];

export default function TabLayout() {
  const { t } = useTranslation();
  const { colors, sizes } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: sizes.hairline,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map(({ name, icon, labelKey }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(labelKey),
            tabBarIcon: ({ focused }) => <TabIcon name={icon} focused={focused} />,
            tabBarLabel: ({ focused, children }) => (
              <Text variant="caption" color={focused ? 'text' : 'textSecondary'} numberOfLines={1}>
                {children}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
