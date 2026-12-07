import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { useFonts } from 'expo-font';

import { fontFamily } from './tokens';

/** Only the weights we use: Newsreader 500, Figtree 400/500/600. Keys must match `fontFamily`. */
const fontMap = {
  [fontFamily.serifMedium]: Newsreader_500Medium,
  [fontFamily.sansRegular]: Figtree_400Regular,
  [fontFamily.sansMedium]: Figtree_500Medium,
  [fontFamily.sansSemiBold]: Figtree_600SemiBold,
};

/** Returns `[loaded, error]`. Keep the splash screen visible until `loaded || error`. */
export function useAppFonts(): [boolean, Error | null] {
  return useFonts(fontMap);
}
