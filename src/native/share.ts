import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';

/** Opens the phone's share panel. Where there is none, copies the text. Answers what happened. */
export async function shareText(message: string): Promise<'shared' | 'copied'> {
  if (Platform.OS === 'web' && !(typeof navigator !== 'undefined' && navigator.share)) {
    await Clipboard.setStringAsync(message);
    return 'copied';
  }
  try {
    await Share.share({ message });
  } catch {
    // Closing the panel counts as an error on some phones.
  }
  return 'shared';
}
export const copyText = (text: string) => Clipboard.setStringAsync(text);
