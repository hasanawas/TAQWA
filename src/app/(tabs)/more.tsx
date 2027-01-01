import { router, type Href } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { archPath } from '../../components/Arch';
import { Icon, type IconName } from '../../components/Icon';
import { Page, Press, Row, Section, Txt } from '../../components/ui';
import { LANGUAGES, t } from '../../i18n';
import { isWebsite } from '../../native/installed';
import { useSize } from '../../native/size';
import { F, useTheme } from '../../theme';

const DOORS: [label: string, icon: IconName, to: string][] = [
  ['Qibla', 'compass', '/qibla'],
  ['Month of prayers', 'calendar-blank', '/times'],
  ['Prayer log', 'list-checks', '/log'],
  ['Fasting', 'moon', '/fasting'],
  ['Hijri calendar', 'calendar-dots', '/calendar'],
  ['Learn by heart', 'brain', '/memorise'],
  ['Words of the prayer', 'chat-text', '/words'],
  ['Hadith', 'book-open', '/hadith'],
  ['Names of Allah', 'star-and-crescent', '/names'],
  ['Zakat', 'hand-coins', '/zakat'],
  ['Guide', 'steps', '/guide'],
  ['On a flight', 'airplane-tilt', '/flight'],
  ['How do you feel?', 'heart', '/feeling'],
];
const SETTINGS: [title: string, hint: string, icon: IconName, to: string][] = [
  ['Reminders', 'What rings, when and how', 'bell', '/reminders'],
  ['Look and feel', 'Light, dark, text size, vibration', 'palette', '/settings/look'],
  // All the names, so that a person finds it from any language.
  ['Language', LANGUAGES.map((l) => l.name).join(', '), 'translate', '/settings/language'],
  ['First page and buttons', 'What you see first', 'rows', '/settings/today'],
  ['Put Taqwa on your home screen', 'It opens like an app, also without internet', 'device-mobile', '/settings/install'],
  ['Home screen widget', 'The next prayer at a glance', 'squares-four', '/settings/widget'],
  ['Your place', 'Town or GPS', 'map-pin', '/place'],
  ['How times are calculated', "Method, Asr, minutes, jama'ah", 'sliders-horizontal', '/settings/times'],
  ['Prayer names', 'Fajr or Subuh, Dhuhr or Zuhr', 'text-aa', '/settings/names'],
  ['Hijri date', 'A day earlier or later', 'moon-stars', '/settings/hijri'],
  ['Your data', 'Backup, restore, delete', 'shield-check', '/settings/data'],
  ['About', 'Sources and mistakes', 'info', '/about'],
];

export default function More() {
  const { c } = useTheme();
  const { width } = useSize();
  return (
    <Page root title={t('More')}>
      <View style={styles.doors}>
        {DOORS.map(([label, icon, to]) => (
          <Press key={to} onPress={() => router.push(to as Href)} style={styles.door} accessibilityLabel={t(label)}>
            <View style={styles.arch}>
              <Svg width={76} height={88} style={StyleSheet.absoluteFill}>
                <Path d={archPath(76, 88, 0, 0, 10)} fill={c.tint} />
              </Svg>
              <View style={{ marginTop: 20 }}><Icon name={icon} size={30} color={c.onTint} /></View>
            </View>
            <Txt kind="small" center fit={(width - 40) / 3 - 8} color={c.text} style={{ fontFamily: F.medium }}>{t(label)}</Txt>
          </Press>
        ))}
      </View>
      <Section title={t('Make it yours')}>
        {SETTINGS.filter(([, , , to]) => (to === '/settings/widget' ? Platform.OS !== 'ios' : to === '/settings/language' ? LANGUAGES.length > 1 : to !== '/settings/install' || isWebsite())).map(([title, hint, icon, to], i) => <Row key={to} first={i === 0} icon={icon} title={t(title)} hint={t(hint)} onPress={() => router.push(to as Href)} />)}
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  doors: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20, paddingTop: 10 },
  door: { width: '33.33%', alignItems: 'center', gap: 7, paddingHorizontal: 4 },
  arch: { width: 76, height: 88, alignItems: 'center', justifyContent: 'center' },
});
