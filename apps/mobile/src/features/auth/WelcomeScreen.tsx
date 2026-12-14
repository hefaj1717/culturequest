import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Image, Screen, Text } from '@/ui';

import { useWelcomeStore } from './welcomeStore';

const SLIDES = [
  { key: 'events', place: 'welcome.places.events' },
  { key: 'stamps', place: 'welcome.places.stamps' },
  { key: 'rewards', place: 'welcome.places.rewards' },
] as const;

/** Three short slides before sign-in. No photos yet: calm plates with the place name. */
export function WelcomeScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const markSeen = useWelcomeStore((state) => state.markSeen);
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index] ?? SLIDES[0];
  const last = index === SLIDES.length - 1;

  const finish = () => {
    markSeen();
    router.replace('/sign-in');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={[styles.top, { minHeight: spacing.xxxl }]}>
        <Text variant="caption">
          {t('welcome.progress', { current: index + 1, total: SLIDES.length })}
        </Text>
        {last ? null : <Button variant="text" label={t('welcome.skip')} onPress={finish} />}
      </View>
      <View style={[styles.body, { gap: spacing.lg }]}>
        <Image placeName={t(slide.place)} aspectRatio={4 / 5} />
        <View style={{ gap: spacing.xs }}>
          <Text variant="title">{t(`welcome.slides.${slide.key}.title`)}</Text>
          <Text color="textSecondary">{t(`welcome.slides.${slide.key}.body`)}</Text>
        </View>
      </View>
      <View style={{ paddingVertical: spacing.md }}>
        <Button
          fullWidth
          label={last ? t('welcome.start') : t('welcome.next')}
          onPress={last ? finish : () => setIndex(index + 1)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  body: { flex: 1, justifyContent: 'center' },
});
