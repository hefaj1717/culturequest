import { colors, type ColorScheme, type ColorToken } from './tokens';

function channel(hex: string, offset: number): number {
  const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

const AA = 4.5;

/** Every foreground that carries content, against every surface it may sit on. */
const contentPairs: [ColorToken, ColorToken][] = [
  ...(
    [
      'text',
      'textSecondary',
      'primary',
      'accent',
      'success',
      'danger',
      'gold',
      'silver',
      'bronze',
    ] as const
  ).flatMap((fg) =>
    (['background', 'surface'] as const).map((bg): [ColorToken, ColorToken] => [fg, bg]),
  ),
  ['text', 'surfaceAlt'],
  ['textSecondary', 'surfaceAlt'],
  ['onPrimary', 'primary'],
  ['onAccent', 'accent'],
];

describe.each<ColorScheme>(['light', 'dark'])('%s palette', (scheme) => {
  const palette = colors[scheme];

  it.each(contentPairs)('%s on %s meets WCAG AA (4.5:1)', (fg, bg) => {
    expect(contrastRatio(palette[fg], palette[bg])).toBeGreaterThanOrEqual(AA);
  });

  it('defines the same tokens as the other scheme', () => {
    expect(Object.keys(palette).sort()).toEqual(Object.keys(colors.light).sort());
  });
});
