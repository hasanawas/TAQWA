import { Linking, Platform } from 'react-native';

/**
 * Asks the phone's own maps app for places nearby. Taqwa itself sends nothing and learns nothing.
 * https://developer.android.com/guide/components/intents-common#ViewMap
 * https://developer.apple.com/library/archive/featuredarticles/iPhoneURLScheme_Reference/MapLinks/MapLinks.html
 * https://developers.google.com/maps/documentation/urls/get-started#search-action
 */
export function findNearby(what: string) {
  const q = encodeURIComponent(what);
  const web = `https://www.google.com/maps/search/?api=1&query=${q}`;
  const url = Platform.select({ android: `geo:0,0?q=${q}`, ios: `https://maps.apple.com/?q=${q}`, default: web });
  // A phone without a maps app still has a browser.
  return Linking.openURL(url).catch(() => Linking.openURL(web)).catch(() => {});
}
