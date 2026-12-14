import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type TextLayoutEvent } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Skeleton, Text } from '@/ui';

const COLLAPSED_LINES = 5;

interface EventDescriptionProps {
  /** Undefined while the details request is still under way. */
  text: string | null | undefined;
}

/** Collapsed after five lines with "Pokaż więcej"; nothing at all without a description. */
export function EventDescription({ text }: EventDescriptionProps) {
  const { t } = useTranslation();
  const { spacing, typography } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  if (text === undefined) {
    return (
      <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.xs }}>
        {[100, 100, 60].map((width, index) => (
          <Skeleton key={index} width={`${width}%`} height={typography.body.lineHeight} />
        ))}
      </View>
    );
  }
  if (!text) return null;

  // Measure once with no limit: lines beyond five mean the toggle is needed.
  const onTextLayout = (event: TextLayoutEvent) => {
    if (!overflows && event.nativeEvent.lines.length > COLLAPSED_LINES) setOverflows(true);
  };

  return (
    <View style={{ gap: spacing.xxs }}>
      <Text
        variant="body"
        numberOfLines={expanded || !overflows ? undefined : COLLAPSED_LINES}
        onTextLayout={overflows ? undefined : onTextLayout}
      >
        {text}
      </Text>
      {overflows ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button
            variant="text"
            label={expanded ? t('events.details.showLess') : t('events.details.showMore')}
            onPress={() => setExpanded((value) => !value)}
          />
        </View>
      ) : null}
    </View>
  );
}
