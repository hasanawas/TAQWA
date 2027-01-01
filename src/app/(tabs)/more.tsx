import { router } from 'expo-router';
import { Platform, View } from 'react-native';
import { PARTS, type PageLink } from '../../components/pages';
import { PagePicture } from '../../components/Scene';
import { Box, Page, Press, Row, Section, Tiles, Txt } from '../../components/ui';
import { LANGUAGES, t } from '../../i18n';
import { isWebsite } from '../../native/installed';
import { useSize } from '../../native/size';
import { useApp } from '../../state/store';
import { F, useTheme } from '../../theme';

type Setting = PageLink & { hint: string };
/** What belongs together stands in one card. */
const SETTINGS: Setting[][] = [
  [
    { to: '/reminders', label: 'Reminders', hint: 'What rings, when and how', icon: 'bell' },
    { to: '/settings/widget', label: 'Home screen widget', hint: 'The next prayer at a glance', icon: 'squares-four' },
  ],
  [
    { to: '/settings/look', label: 'Theme and text size', hint: 'Colors, dark mode, vibration', icon: 'palette' },
    { to: '/settings/design', label: 'Designs', hint: 'Tasbih, first page, patterns and more', icon: 'paint-brush' },
    { to: '/settings/today', label: 'First page and buttons', hint: 'What you see first', icon: 'rows' },
    // All the names, so that a person finds it from any language.
    { to: '/settings/language', label: 'Language', hint: LANGUAGES.map((l) => l.name).join(', '), icon: 'translate' },
  ],
  [
    { to: '/place', label: 'Your place', hint: 'Town or GPS', icon: 'map-pin' },
    { to: '/settings/times', label: 'How times are calculated', hint: "Method, Asr, minutes, jama'ah", icon: 'sliders-horizontal' },
    { to: '/settings/names', label: 'Prayer names', hint: 'Fajr or Subuh, Dhuhr or Zuhr', icon: 'text-aa' },
    { to: '/settings/hijri', label: 'Hijri date', hint: 'A day earlier or later', icon: 'moon-stars' },
  ],
  [
    { to: '/settings/install', label: 'Put Taqwa on your home screen', hint: 'It opens like an app, also without internet', icon: 'device-mobile' },
    { to: '/settings/data', label: 'Your data', hint: 'Backup, restore, delete', icon: 'shield-check' },
    { to: '/about', label: 'About', hint: 'Sources and mistakes', icon: 'info' },
  ],
];
const offered = ({ to }: Setting) => (to === '/settings/widget' ? Platform.OS !== 'ios' : to === '/settings/language' ? LANGUAGES.length > 1 : to !== '/settings/install' || isWebsite());

export default function More() {
  const style = useApp((s) => s.design.more);
  return (
    <Page root title={t('More')}>
      {PARTS.map((part, i) => (
        <Section key={part.title} title={t(part.title)} box={style === 'list'} style={!i && { marginTop: 8 }}>
          {style === 'list' ? part.pages.map((x, k) => <Row key={x.to} first={!k} icon={x.icon} title={t(x.label)} onPress={() => router.push(x.to)} />) : <Doors pages={part.pages} plain={style === 'icons'} />}
        </Section>
      ))}
      <Section title={t('Make it yours')}>
        <View style={{ gap: 14 }}>
          {SETTINGS.map((group, i) => (
            <Box key={i}>{group.filter(offered).map((x, k) => <Row key={x.to} first={!k} icon={x.icon} title={t(x.label)} hint={t(x.hint)} onPress={() => router.push(x.to)} />)}</Box>
          ))}
        </View>
      </Section>
    </Page>
  );
}

function Doors({ pages, plain }: { pages: PageLink[]; plain: boolean }) {
  const { c } = useTheme();
  const { width } = useSize();
  // Three beside each other on a phone, six on a wide screen.
  const least = width > 560 ? 90 : Math.min(96, (width - 60) / 3);
  return (
    <Tiles least={least} gap={12} style={{ rowGap: 20, paddingTop: 2 }}>
      {pages.map((x) => (
        <Press key={x.to} feel="push" onPress={() => router.push(x.to)} style={{ alignItems: 'center', gap: 8 }} accessibilityLabel={t(x.label)}>
          <PagePicture plain={plain} to={x.to} icon={x.icon} width={88} />
          <Txt kind="small" size={13.5} center fit={least} color={c.text} style={{ fontFamily: F.medium }}>{t(x.label)}</Txt>
        </Press>
      ))}
    </Tiles>
  );
}
