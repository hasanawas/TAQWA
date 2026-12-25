import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran/400Regular';
import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { Amiri_700Bold } from '@expo-google-fonts/amiri/700Bold';
import { ScheherazadeNew_400Regular } from '@expo-google-fonts/scheherazade-new/400Regular';
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import { Platform } from 'react-native';

export const LETTERS = { Amiri_400Regular, Amiri_700Bold, AmiriQuran_400Regular, ScheherazadeNew_400Regular };

/** The Arabic letters are large, so the first screen does not wait for them. */
export function loadArabic() {
  if (Platform.OS !== 'web') return void Font.loadAsync(LETTERS).catch(() => {});
  // Told where they are, a browser gets each of them only when a page shows text in it.
  const style = document.createElement('style');
  style.textContent = Object.entries(LETTERS).map(([name, file]) => `@font-face{font-family:"${name}";src:url("${Asset.fromModule(file).uri}");font-display:swap}`).join('');
  document.head.append(style);
}
