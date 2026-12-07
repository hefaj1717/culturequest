import type { ComponentRef, Ref } from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { maxFontSizeMultiplier, useTheme, type ColorToken, type TypographyVariant } from '@/theme';

export type TextRef = ComponentRef<typeof RNText>;

export interface TextProps extends RNTextProps {
  ref?: Ref<TextRef>;
  variant?: TypographyVariant;
  /** Defaults: `textSecondary` for secondary and caption, `text` for everything else. */
  color?: ColorToken;
  align?: 'auto' | 'left' | 'center' | 'right';
}

const HEADER_VARIANTS: ReadonlySet<TypographyVariant> = new Set(['display', 'title', 'heading']);
const SECONDARY_VARIANTS: ReadonlySet<TypographyVariant> = new Set(['secondary', 'caption']);

export function Text({ variant = 'body', color, align, style, ...rest }: TextProps) {
  const theme = useTheme();
  const resolvedColor = color ?? (SECONDARY_VARIANTS.has(variant) ? 'textSecondary' : 'text');

  return (
    <RNText
      accessibilityRole={HEADER_VARIANTS.has(variant) ? 'header' : undefined}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...rest}
      style={[
        theme.typography[variant],
        { color: theme.colors[resolvedColor] },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}
