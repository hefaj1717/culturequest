// Deep imports keep the bundle to the icons we use (the package root pulls in ~1500 icons).
import { CompassIcon } from 'phosphor-react-native/src/icons/Compass';
import { FlagBannerIcon } from 'phosphor-react-native/src/icons/FlagBanner';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { UserIcon } from 'phosphor-react-native/src/icons/User';

import { useTheme } from '@/theme';

export type TabName = 'home' | 'discover' | 'quests' | 'profile';

const ICONS = {
  home: HouseIcon,
  discover: CompassIcon,
  quests: FlagBannerIcon,
  profile: UserIcon,
} as const;

export function TabIcon({ name, focused }: { name: TabName; focused: boolean }) {
  const { sizes, colors } = useTheme();
  const Icon = ICONS[name];
  return (
    <Icon
      size={sizes.iconTab}
      color={focused ? colors.text : colors.textSecondary}
      weight="regular"
    />
  );
}
