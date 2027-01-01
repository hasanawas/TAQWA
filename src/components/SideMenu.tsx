// On a computer or a tablet the parts of the app stand in a menu at the side, in place of the bar at the bottom.
import { router, usePathname, type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME } from '../brand';
import { t } from '../i18n';
import { HIJRI_MONTHS } from '../lib/hijri.ts';
import { prayerName, type TimeKey } from '../lib/prayer.ts';
import { clockText, inWords } from '../lib/time.ts';
import { menuWidth } from '../native/size';
import { use24, useNames, useNow } from '../state/clock';
import { useApp, type TabId } from '../state/store';
import { F, useTheme } from '../theme';
import { archPath } from './Arch';
import { Icon, type IconName } from './Icon';
import { Logo } from './Logo';
import { PARTS } from './pages';
import { TABS } from './tabs';
import { Press, Txt } from './ui';

type Entry = { to: string; label: string; icon: IconName; tab?: boolean };
/** Pages that are opened from another one, and the one they belong to. */
const PART_OF: [begins: string, of: string][] = [
  ['/prayer/', '/'], ['/reader', '/quran'], ['/player', '/quran'], ['/adhkar/', '/duas'], ['/dua/', '/duas'], ['/topics/', '/duas'],
  ['/settings/', '/more'], ['/about', '/more'], ['/privacy', '/more'], ['/place', '/more'], ['/reminder', '/reminders'], ['/coming', '/reminders'],
];
const within = (path: string, to: string) => path === to || (to !== '/' && path.startsWith(`${to}/`));

function go(x: Entry, path: string) {
  if (within(path, x.to) && path === x.to) return;
  // The pages of the bar lie below all others. Another page takes the place of the one that is open, so that they do not pile up.
  if (x.tab) router.dismissTo(x.to as Href);
  else if (path === '/' || Object.values(TABS).some((tab) => path === `/${tab.route}`)) router.push(x.to as Href);
  else router.replace(x.to as Href);
}

export function SideMenu({ menu }: { menu: 'rail' | 'side' }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const tabs = useApp((s) => s.tabs);
  const shown = usePathname();
  const path = PART_OF.find(([begins]) => shown.startsWith(begins))?.[1] ?? shown.replace(/^\/tab-/, '/');
  const tab = (id: TabId | 'today' | 'more'): Entry => ({ to: id === 'today' ? '/' : `/${TABS[id].route}`, label: TABS[id].label, icon: TABS[id].icon, tab: true });
  const main = (['today', ...tabs] as const).map(tab);
  const more = tab('more');
  const inBar = tabs.map((id) => `/${id}`);
  const open = (x: Entry) => within(path, x.to.replace(/^\/tab-/, '/'));
  const reminders = !tabs.includes('reminders') && path === '/reminders';
  const side = menu === 'side';
  return (
    <View role="navigation" aria-label={t('Menu')} style={[styles.menu, { width: menuWidth(menu), backgroundColor: c.raised, borderEndColor: c.line, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 14 }]}>
      <Head side={side} />
      {side ? (
        <>
          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 12 }}>
            {main.map((x) => <Line key={x.to} x={x} on={open(x)} onPress={() => go(x, shown)} />)}
            {PARTS.map((part) => {
              const pages = part.pages.filter((x) => !inBar.includes(x.to));
              if (!pages.length) return null;
              return (
                <View key={part.title}>
                  <Txt kind="tiny" style={styles.title}>{t(part.title)}</Txt>
                  {pages.map((x) => <Line key={x.to} x={x} on={open(x)} onPress={() => go(x, shown)} />)}
                </View>
              );
            })}
          </ScrollView>
          <View style={[styles.foot, { borderTopColor: c.line }]}>
            <Line x={{ ...more, label: 'More and settings' }} on={open(more) || reminders} onPress={() => go(more, shown)} />
            <NextPrayer />
          </View>
        </>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          {[...main, more].map((x) => <Gate key={x.to} x={x} on={open(x)} onPress={() => go(x, shown)} />)}
        </View>
      )}
    </View>
  );
}

/** The logo as on the app's icon, and today's date. */
function Head({ side }: { side: boolean }) {
  const { c } = useTheme();
  const now = useNow();
  return (
    <View style={[styles.head, side ? { paddingHorizontal: 22 } : { justifyContent: 'center' }]}>
      <View style={[styles.tile, { backgroundColor: c.tone('#0B6B50') }]}><Logo height={17} body="#FAF8F0" dots="#D6B56D" /></View>
      {side && (
        <View style={{ flex: 1 }}>
          <Txt kind="heading" numberOfLines={1}>{APP_NAME}</Txt>
          {now && <Txt kind="tiny" numberOfLines={1}>{`${now.hijri.d} ${t(HIJRI_MONTHS[now.hijri.m - 1])} ${now.hijri.y}`}</Txt>}
        </View>
      )}
    </View>
  );
}

function Line({ x, on, onPress }: { x: Entry; on: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press feel="row" accessibilityRole="link" aria-current={on ? 'page' : undefined} accessibilityState={{ selected: on }} onPress={onPress} style={styles.line}>
      {on && <View style={[StyleSheet.absoluteFill, { borderRadius: 12, backgroundColor: c.tint }]} />}
      <View><Icon name={x.icon} size={20} color={on ? c.onTint : c.soft} filled={on} /></View>
      <Txt size={15} most={1.3} numberOfLines={1} color={on ? c.onTint : c.text} style={{ flex: 1, fontFamily: on ? F.strong : F.medium }}>{t(x.label)}</Txt>
    </Press>
  );
}

/** The narrow bar shows the open page in an archway, as the bar at the bottom does. */
function Gate({ x, on, onPress }: { x: Entry; on: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press accessibilityRole="link" aria-current={on ? 'page' : undefined} accessibilityState={{ selected: on }} accessibilityLabel={t(x.label)} onPress={onPress} style={styles.gate}>
      <View style={styles.gateIcon}>
        {on && <Svg width={50} height={44} style={StyleSheet.absoluteFill} aria-hidden><Path d={archPath(50, 44, 0, 0, 6)} fill={c.primary} /></Svg>}
        <View style={on && { marginTop: 9 }}><Icon name={x.icon} size={on ? 23 : 25} color={on ? c.onPrimary : c.soft} filled={on} /></View>
      </View>
      <Txt kind="tiny" most={1.2} fit={80} center numberOfLines={1} color={on ? c.text : c.soft} style={{ fontFamily: on ? F.strong : F.medium }}>{t(x.label)}</Txt>
    </Press>
  );
}

/** The next prayer, on every page. */
function NextPrayer() {
  const { c } = useTheme();
  const now = useNow();
  const names = useNames();
  const h24 = use24();
  if (!now) return null;
  const { key, at } = now.current.next;
  return (
    <Press feel="push" onPress={() => router.dismissTo('/')} style={[styles.next, { backgroundColor: c.wall }]}>
      <View style={{ flex: 1 }}>
        <Txt kind="strong" most={1.2} color={c.onWall}>{prayerName(names, key as TimeKey, now.day)}</Txt>
        <Txt kind="tiny" most={1.2} color={c.onWallSoft}>{clockText(at, now.place.tz, h24).join(' ').trim()}</Txt>
      </View>
      <Txt kind="number" size={16} most={1.2} color={c.gold}>{inWords(at - now.ms)}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  menu: { borderEndWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  tile: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  foot: { gap: 10, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  title: { marginTop: 18, marginBottom: 6, paddingHorizontal: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 42, borderRadius: 12, paddingHorizontal: 12, marginBottom: 2 },
  gate: { alignItems: 'center', gap: 4, width: 84, minHeight: 66 },
  gateIcon: { width: 50, height: 44, alignItems: 'center', justifyContent: 'center' },
  next: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 },
});
