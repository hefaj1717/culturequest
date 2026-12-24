/**
 * Design tokens – the single source of truth for colours, type, spacing, radii and motion.
 * Values mirror the tables in CLAUDE.md. Do not hardcode any of these outside `src/theme/`.
 */
import type { TextStyle } from 'react-native';

export type ColorScheme = 'light' | 'dark';

export type ColorToken =
  | 'background'
  | 'surface'
  | 'surfaceAlt'
  | 'border'
  | 'text'
  | 'textSecondary'
  | 'textMuted'
  | 'primary'
  | 'onPrimary'
  | 'accent'
  | 'onAccent'
  | 'success'
  | 'gold'
  | 'silver'
  | 'bronze'
  | 'danger'
  | 'overlay'
  | 'scrim'
  | 'cameraOverlay'
  | 'onCamera'
  | 'qrDark'
  | 'qrLight';

export type Palette = Record<ColorToken, string>;

export const colors: Record<ColorScheme, Palette> = {
  light: {
    background: '#FAF6F0',
    surface: '#FFFFFF',
    surfaceAlt: '#F2ECE3',
    border: '#E8E0D5',
    text: '#1E1E24',
    textSecondary: '#5B6670',
    /** Placeholders and inactive elements only – 3.6:1, never body content. */
    textMuted: '#7A838C',
    primary: '#4F6874',
    onPrimary: '#FFFFFF',
    /** "Happening now" and the single main action on a screen. */
    accent: '#A63446',
    onAccent: '#FFFFFF',
    success: '#2F7373',
    gold: '#8A6A2B',
    silver: '#626E76',
    bronze: '#8C5A3A',
    danger: '#B42318',
    /** Backdrop behind the bottom sheet and modals. */
    overlay: 'rgba(30, 30, 36, 0.4)',
    /** Behind icon buttons that sit on a photo (back, share on event details). */
    scrim: 'rgba(250, 246, 240, 0.88)',
    /** Dims the camera preview around the QR frame. The preview is dark in both themes. */
    cameraOverlay: 'rgba(0, 0, 0, 0.55)',
    /** Text, frame and icons on the camera preview. */
    onCamera: '#FFFFFF',
    /** QR codes are dark on light in both themes: inverted codes do not scan everywhere. */
    qrDark: '#000000',
    qrLight: '#FFFFFF',
  },
  dark: {
    background: '#17171C',
    surface: '#212127',
    surfaceAlt: '#2A2A31',
    border: '#2E2E36',
    text: '#F4EEE6',
    textSecondary: '#A9B4BA',
    textMuted: '#7F8A90',
    primary: '#9DB4BF',
    onPrimary: '#17171C',
    accent: '#D46A79',
    onAccent: '#17171C',
    success: '#6FB8B5',
    gold: '#E4C36D',
    silver: '#BCCBD0',
    bronze: '#D4A47D',
    danger: '#F97066',
    overlay: 'rgba(0, 0, 0, 0.6)',
    scrim: 'rgba(23, 23, 28, 0.72)',
    cameraOverlay: 'rgba(0, 0, 0, 0.55)',
    onCamera: '#FFFFFF',
    qrDark: '#000000',
    qrLight: '#FFFFFF',
  },
};

/** Font family names as registered by `useAppFonts` (see fonts.ts). */
export const fontFamily = {
  serifMedium: 'Newsreader_500Medium',
  sansRegular: 'Figtree_400Regular',
  sansMedium: 'Figtree_500Medium',
  sansSemiBold: 'Figtree_600SemiBold',
} as const;

export type TypographyVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'itemTitle'
  | 'body'
  | 'secondary'
  | 'label'
  | 'caption'
  | 'number';

/**
 * Weight is encoded in the font family (one file per weight), so `fontWeight` is intentionally
 * not set – on Android combining a custom family with fontWeight can fall back to the system font.
 */
export const typography: Record<TypographyVariant, TextStyle> = {
  display: { fontFamily: fontFamily.serifMedium, fontSize: 32, lineHeight: 38 },
  title: { fontFamily: fontFamily.serifMedium, fontSize: 24, lineHeight: 30 },
  heading: { fontFamily: fontFamily.sansSemiBold, fontSize: 20, lineHeight: 26 },
  itemTitle: { fontFamily: fontFamily.sansSemiBold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fontFamily.sansRegular, fontSize: 16, lineHeight: 24 },
  secondary: { fontFamily: fontFamily.sansRegular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fontFamily.sansSemiBold, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fontFamily.sansMedium, fontSize: 12, lineHeight: 16 },
  number: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 40,
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  /** Horizontal screen margin. */
  screen: 20,
} as const;

export const radius = {
  card: 14,
  image: 14,
  button: 12,
  field: 12,
  /** Bottom sheet top corners. */
  sheet: 20,
  pill: 999,
} as const;

export const sizes = {
  buttonHeight: 48,
  /** Text field: a little taller than a button, so descenders (ą, ę, g, j, y) never touch the edge. */
  fieldHeight: 52,
  hitTarget: 44,
  iconTab: 22,
  iconButton: 20,
  hairline: 1,
  /** Outline of a selected filter chip – reads as chosen without a fill. */
  chipSelectedBorder: 1.5,
  sheetHandleWidth: 36,
  sheetHandleHeight: 4,
  listItemMinHeight: 56,
  chipHeight: 36,
  /** Square photo in list rows (Discover, Home). */
  thumbnail: 72,
  avatar: 64,
  /** Passport stamp circle and its outline. */
  stamp: 84,
  stampBorder: 1.5,
  /** The stamp on the check-in success screen. */
  stampLarge: 148,
  stampLargeBorder: 2,
  progressHeight: 4,
  /** Accent dot next to "Trwa" / "Live". */
  liveDot: 8,
  checkbox: 24,
  checkboxBorder: 1.5,
  checkboxIcon: 16,
  /** Reward pick-up QR code (largest; smaller on narrow screens). */
  rewardQr: 240,
  /** Event details photo: share of the screen height. */
  heroFraction: 0.4,
  /** QR frame on the scanner: share of the screen width, and its outline. */
  scannerFrameFraction: 0.68,
  scannerFrameBorder: 2,
  /** Cloudflare Turnstile shows a 300×65 box when it needs a click. */
  captchaHeight: 72,
} as const;

/** Maximum text scale we design for; larger system settings are capped to keep layouts intact. */
export const maxFontSizeMultiplier = 1.3;
/** Text fields may grow a bit further: what you type must stay readable. The field grows with it. */
export const fieldMaxFontSizeMultiplier = 1.4;

export const motion = {
  durationFast: 200,
  durationBase: 250,
  /** Critically damped spring – no bounce. */
  spring: { damping: 30, stiffness: 300, mass: 1, overshootClamping: true },
  pressedOpacity: 0.7,
  disabledOpacity: 0.45,
  skeletonOpacity: { from: 1, to: 0.5 },
  /** Check-in stamp: it hangs, comes down with gathering speed and presses into the page. */
  stamp: {
    delay: 150,
    fall: 280,
    press: 220,
    fromScale: 1.8,
    fromRotate: -14,
    restRotate: -6,
    pressScale: 0.94,
  },
  /** After the impact the rewards fade in. */
  rewardsDelay: 450,
} as const;

/** The only shadow allowed in light mode is the bottom sheet's. */
export const elevation = {
  sheet: {
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
} as const;

export interface Theme {
  scheme: ColorScheme;
  colors: Palette;
  typography: typeof typography;
  spacing: typeof spacing;
  radius: typeof radius;
  sizes: typeof sizes;
  motion: typeof motion;
  elevation: typeof elevation;
}

export const themes: Record<ColorScheme, Theme> = {
  light: {
    scheme: 'light',
    colors: colors.light,
    typography,
    spacing,
    radius,
    sizes,
    motion,
    elevation,
  },
  dark: {
    scheme: 'dark',
    colors: colors.dark,
    typography,
    spacing,
    radius,
    sizes,
    motion,
    elevation,
  },
};
