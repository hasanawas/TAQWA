import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import * as Font from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Opening } from '../components/Opening';
import { Oops } from '../components/Oops';
import { SheetHost, useSheets } from '../components/sheet';
import { loadArabic } from '../native/arabic';
import { useFollowMe } from '../native/locate';
import { useOffline } from '../native/offline';
import { COLUMN } from '../native/size';
import { useKeepReminders } from '../native/sync';
import { rtl } from '../i18n';
import { beginLanguage, speak, useLanguage } from '../state/language';
import { get, load, useApp } from '../state/store';
import { ThemeProvider, useTheme } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = { anchor: '(tabs)', screenErrorBoundary: Oops };

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [fonts, problem] = Font.useFonts({ Outfit_500Medium, Outfit_600SemiBold, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold });
  useEffect(() => {
    void load()
      .then(() => {
        beginLanguage();
        return speak(get().language);
      })
      .finally(() => setReady(true));
    loadArabic();
  }, []);
  const show = ready && (fonts || !!problem);
  useEffect(() => {
    if (!show) return;
    SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS === 'web') document.getElementById('splash')?.classList.add('gone');
  }, [show]);
  if (!show) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <Frame />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function Frame() {
  const { c } = useTheme();
  const language = useLanguage();
  const motion = useApp((s) => s.look.motion);
  const covered = useSheets().length > 0;
  useKeepReminders();
  useFollowMe();
  useOffline();
  useEffect(() => {
    if (Platform.OS !== 'web') void SystemUI.setBackgroundColorAsync(c.bg);
    else document.documentElement.style.colorScheme = c.dark ? 'dark' : 'light';
  }, [c]);
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = language;
  }, [language]);
  // Everything inside follows this direction. A browser also wants to be told in its own way.
  return (
    <View key={language} {...(Platform.OS === 'web' ? ({ dir: rtl() ? 'rtl' : 'ltr' } as object) : null)} style={{ direction: rtl() ? 'rtl' : 'ltr', flex: 1, width: '100%', maxWidth: COLUMN, alignSelf: 'center', backgroundColor: c.bg }}>
      {/* While a panel is open, screen readers only see the panel. */}
      <View style={{ flex: 1 }} aria-hidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: motion ? 'default' : 'none' }} />
      </View>
      <Opening />
      <SheetHost />
    </View>
  );
}
