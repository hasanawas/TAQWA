import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import * as Font from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Platform, View, type ViewInstance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Opening } from '../components/Opening';
import { Oops } from '../components/Oops';
import { SheetHost, useCovered } from '../components/sheet';
import { SideMenu } from '../components/SideMenu';
import { loadArabic } from '../native/arabic';
import { useFollowMe } from '../native/locate';
import { useOffline } from '../native/offline';
import { column, useMenu } from '../native/size';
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

/** Pages that are one column from top to bottom. Every other page has its words in a column and goes from side to side. */
const NARROW: Record<string, 'bg' | 'wall'> = { reader: 'bg', player: 'wall', 'adhkar/[set]': 'bg', 'guide/walk': 'bg', 'guide/rounds': 'bg', 'kids/story/[id]': 'bg' };

function Frame() {
  const { c } = useTheme();
  const language = useLanguage();
  const motion = useApp((s) => s.look.motion);
  const covered = useCovered();
  const menu = useMenu();
  const welcome = usePathname() === '/welcome';
  const below = useRef<ViewInstance>(null);
  useKeepReminders();
  useFollowMe();
  useOffline();
  useEffect(() => {
    if (Platform.OS !== 'web') return void SystemUI.setBackgroundColorAsync(c.bg);
    const { style } = document.documentElement;
    style.colorScheme = c.dark ? 'dark' : 'light';
    style.background = c.bg;
    style.setProperty('--focus', c.primary);
    style.setProperty('--page', c.bg);
    style.setProperty('--bar', c.faint);
  }, [c]);
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = language;
  }, [language]);
  // While a panel is open, the keyboard stays in the panel too.
  useEffect(() => {
    if (Platform.OS === 'web' && below.current) (below.current as unknown as HTMLElement).inert = covered;
  }, [covered]);
  const layout = ({ route, children }: { route: { name: string }; children: ReactElement }) =>
    menu !== 'bottom' && NARROW[route.name] ? <View style={{ flex: 1, backgroundColor: c[NARROW[route.name]] }}><View style={[column, { flex: 1 }]}>{children}</View></View> : children;
  // Everything inside follows this direction. A browser also wants to be told in its own way.
  return (
    <View key={language} {...(Platform.OS === 'web' ? ({ dir: rtl() ? 'rtl' : 'ltr' } as object) : null)} style={{ direction: rtl() ? 'rtl' : 'ltr', flex: 1, backgroundColor: c.bg }}>
      {/* While a panel is open, screen readers only see the panel. */}
      <View ref={below} style={{ flex: 1, flexDirection: 'row' }} aria-hidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
        {menu !== 'bottom' && !welcome && <SideMenu menu={menu} />}
        <View style={{ flex: 1 }}>
          <Stack screenLayout={layout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: motion ? 'default' : 'none' }} />
        </View>
      </View>
      <Opening />
      <SheetHost />
    </View>
  );
}
