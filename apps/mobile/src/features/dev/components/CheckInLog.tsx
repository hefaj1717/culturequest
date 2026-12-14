import { useTranslation } from 'react-i18next';
import { Share, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import { formatCheckInLog, useCheckInDevLog } from '../../check-in/devLog';

/** The last check-in attempts on this phone, to read out or send after a field test. */
export function CheckInLog() {
  const { t, i18n } = useTranslation();
  const { colors, spacing, sizes } = useTheme();
  const attempts = useCheckInDevLog((state) => state.attempts);
  const clear = useCheckInDevLog((state) => state.clear);

  if (attempts.length === 0) {
    return (
      <Text variant="body" color="textSecondary">
        {t('dev.log.empty')}
      </Text>
    );
  }

  return (
    <View style={{ gap: spacing.md }}>
      <View>
        {attempts.map((attempt) => (
          <View
            key={`${attempt.at}-${attempt.target.id}`}
            style={{
              paddingVertical: spacing.xs,
              borderBottomWidth: sizes.hairline,
              borderBottomColor: colors.border,
            }}
          >
            <Text variant="label">
              {t('dev.log.line', {
                time: new Date(attempt.at).toLocaleTimeString(i18n.language),
                result: attempt.result,
              })}
            </Text>
            <Text variant="secondary" style={styles.tabular}>
              {t('dev.log.numbers', {
                distance: attempt.distanceM ?? '–',
                accuracy: Math.round(attempt.accuracyM),
                kind: attempt.target.kind,
              })}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ gap: spacing.xs }}>
        <Button
          variant="outline"
          label={t('dev.log.share')}
          onPress={() => void Share.share({ message: formatCheckInLog(attempts) })}
        />
        <Button variant="text" label={t('dev.log.clear')} onPress={clear} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ tabular: { fontVariant: ['tabular-nums'] } });
