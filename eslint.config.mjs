// @ts-check
import { defineConfig, globalIgnores } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';
import prettierConfig from 'eslint-config-prettier/flat';
import globals from 'globals';

/**
 * Style properties whose numbers must come from theme tokens. Layout values that are not
 * tokens by design (flex, opacity, zIndex, width/height, percentages, animation values)
 * are intentionally not listed.
 */
const TOKEN_STYLE_PROPS = [
  'fontSize',
  'lineHeight',
  'letterSpacing',
  'borderRadius',
  'border(Top|Bottom)(Left|Right|Start|End)Radius',
  'border(Start|End)(Start|End)Radius',
  'padding(Top|Bottom|Left|Right|Start|End|Horizontal|Vertical|Block|BlockStart|BlockEnd|Inline|InlineStart|InlineEnd)?',
  'margin(Top|Bottom|Left|Right|Start|End|Horizontal|Vertical|Block|BlockStart|BlockEnd|Inline|InlineStart|InlineEnd)?',
  'gap',
  'rowGap',
  'columnGap',
].join('|');

const KEY = `/^(${TOKEN_STYLE_PROPS})$/`;
const KEY_MATCH = `:matches([key.name=${KEY}], [key.value=${KEY}])`;

const themeRules = [
  {
    selector: 'Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
    message: 'Hex colours live in src/theme/tokens.ts. Use theme.colors.* (useTheme).',
  },
  {
    selector: 'TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/]',
    message: 'Hex colours live in src/theme/tokens.ts. Use theme.colors.* (useTheme).',
  },
  {
    selector: 'Literal[value=/^\\s*(rgb|rgba|hsl|hsla)\\(/i]',
    message: 'Colours live in src/theme/tokens.ts. Use theme.colors.* (useTheme).',
  },
  {
    // 0, 1 (hairline) and StyleSheet.hairlineWidth are allowed; any other number literal is not.
    selector: `Property${KEY_MATCH} > Literal.value[raw=/^\\d/]:not([raw=/^(0|1)$/])`,
    message:
      'Use theme tokens (typography, spacing, radius) instead of raw numbers. Allowed: 0, 1, StyleSheet.hairlineWidth.',
  },
  {
    selector: `Property${KEY_MATCH} > UnaryExpression.value[operator='-'] > Literal[raw=/^\\d/]:not([raw=/^(0|1)$/])`,
    message: 'Use theme tokens instead of raw numbers (negative spacing: -theme.spacing.*).',
  },
];

export default defineConfig([
  globalIgnores([
    '**/node_modules/',
    '**/.expo/',
    '**/dist/',
    '**/coverage/',
    'apps/mobile/ios/',
    'apps/mobile/android/',
    '**/expo-env.d.ts',
    'packages/db-types/src/database.ts',
    'supabase/',
  ]),

  expoConfig,

  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },

  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // TypeScript already resolves every import (including the @/ alias) during typecheck;
      // eslint-plugin-import cannot read tsconfig paths without an extra resolver package.
      'import/no-unresolved': 'off',
      // Noise for TS: flags `i18n.use()` on i18next's default export, which is the documented API.
      'import/no-named-as-default-member': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  {
    files: ['apps/mobile/src/**/*.{ts,tsx}'],
    ignores: ['apps/mobile/src/theme/**'],
    rules: {
      'no-restricted-syntax': ['error', ...themeRules],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'phosphor-react-native',
              allowTypeImports: true,
              message:
                "Import single icons: import { HouseIcon } from 'phosphor-react-native/src/icons/House'. The package root bundles every icon.",
            },
          ],
        },
      ],
    },
  },

  {
    // Screens never talk to Supabase directly – only through features/*/hooks.ts.
    files: ['apps/mobile/src/app/**/*.{ts,tsx}', 'apps/mobile/src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'phosphor-react-native',
              allowTypeImports: true,
              message: "Import single icons from 'phosphor-react-native/src/icons/<Name>'.",
            },
            { name: '@supabase/supabase-js', message: 'Use hooks from features/*/hooks.ts.' },
          ],
          patterns: [
            {
              group: ['**/lib/supabase', '@/lib/supabase'],
              message: 'Use hooks from features/*/hooks.ts.',
            },
          ],
        },
      ],
    },
  },

  {
    files: ['**/*.test.{ts,tsx}', '**/jest.setup.ts'],
    languageOptions: { globals: { ...globals.jest } },
  },

  {
    files: ['**/*.config.{js,mjs,cjs,ts}', '**/metro.config.js', 'eslint.config.mjs'],
    languageOptions: { globals: { ...globals.node } },
  },

  // Must stay last: turns off rules that conflict with Prettier.
  prettierConfig,
]);
