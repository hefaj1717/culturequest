import { BellIcon } from 'phosphor-react-native/src/icons/Bell';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import {
  Avatar,
  IconButton,
  LiveIndicator,
  ProgressBar,
  SearchField,
  SectionHeader,
  SegmentedControl,
} from '@/ui';

import { DevSection } from './DevSection';

/** Header, search and progress pieces used by Home, Discover and Profile. */
export function NavigationSamples() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const [view, setView] = useState<'list' | 'map'>('list');
  const [query, setQuery] = useState('');

  return (
    <DevSection title={t('dev.sectionNavigation')}>
      <SectionHeader
        title={t('dev.sampleHeading')}
        action={{ label: t('home.all'), onPress: () => undefined }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Avatar name={t('dev.sampleName')} />
        <IconButton
          icon={BellIcon}
          badge
          accessibilityLabel={t('home.notifications')}
          onPress={() => undefined}
        />
        <LiveIndicator />
      </View>
      <SegmentedControl
        accessibilityLabel={t('discover.view')}
        value={view}
        onChange={setView}
        options={[
          { value: 'list', label: t('discover.viewList') },
          { value: 'map', label: t('discover.viewMap') },
        ]}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t('discover.searchPlaceholder')}
      />
      <ProgressBar value={0.5} accessibilityLabel={t('quests.progress', { done: 2, count: 4 })} />
    </DevSection>
  );
}
