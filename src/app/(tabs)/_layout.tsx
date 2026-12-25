import { router, Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { archPath } from '../../components/Arch';
import { Icon } from '../../components/Icon';
import { RecitalBar } from '../../components/recital';
import { TABS } from '../../components/tabs';
import { Press, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { useSize } from '../../native/size';
import { useRecital } from '../../state/recite';
import { useApp } from '../../state/store';
import { F, useTheme } from '../../theme';

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(p) => <Bottom {...p} />} backBehavior="history" screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      {Object.values(TABS).map((tab) => <Tabs.Screen key={tab.route} name={tab.route} options={{ title: t(tab.label) }} />)}
    </Tabs>
  );
}

/** The bottom bar. The user picks what sits between Today and More. The open page has its own small archway. */
function Bottom({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { c } = useTheme();
  const tabs = useApp((s) => s.tabs);
  const here = state.routes[state.index]?.name;
  const room = (useSize().width - 12) / (tabs.length + 2) - 4;
  const recital = useRecital();
  return (
    <>
      <RecitalBar onOpen={() => { if (recital) router.push(`/reader?s=${recital.at.s}&a=${recital.at.a}`); }} />
      <View accessibilityRole="tablist" style={[styles.bar, { backgroundColor: c.raised, borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, 8) }]}>
        {(['today', ...tabs, 'more'] as const).map((id) => {
          const tab = TABS[id];
          const route = state.routes.find((r) => r.name === tab.route);
          if (!route) return null;
          const on = here === tab.route;
          return (
            <Press key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={t(tab.label)} onPress={() => navigateToTab(route.key)} style={styles.tab}>
              <View style={styles.icon}>
                {on && (
                  <Svg width={46} height={40} style={StyleSheet.absoluteFill} aria-hidden>
                    <Path d={archPath(46, 40, 0, 0, 5)} fill={c.primary} />
                  </Svg>
                )}
                <View style={on && { marginTop: 9 }}>
                  <Icon name={tab.icon} size={on ? 22 : 24} color={on ? c.onPrimary : c.soft} filled={on} />
                </View>
              </View>
              <Txt kind="tiny" most={1.35} fit={room} numberOfLines={1} color={on ? c.text : c.soft} style={{ fontFamily: on ? F.strong : F.medium }}>{t(tab.label)}</Txt>
            </Press>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 7, paddingHorizontal: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 3, minHeight: 60 },
  icon: { width: 46, height: 40, alignItems: 'center', justifyContent: 'center' },
});
