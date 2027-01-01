import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { archPath } from '../components/Arch';
import { Figure } from '../components/Figure';
import { Icon } from '../components/Icon';
import { KidScene } from '../components/KidScene';
import { Wall } from '../components/Lattice';
import { Arabic, Btn, Card, Chip, Field, IconBtn, Page, Press, Progress, Section, Sheet, Txt } from '../components/ui';
import { t } from '../i18n';
import { DEEDS, KID_DUAS, KID_SURAHS, LETTERS, STORIES } from '../lib/kids.ts';
import { knock, tick } from '../native/haptics';
import { useSize } from '../native/size';
import { addChild, nameChild, removeChild, toggleDeed, useDeeds, useDone } from '../state/kids';
import { patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { Source } from '../components/guide';

/** An arch with Arabic in it, for what has no picture. */
function Written({ text, width, size }: { text: string; width: number; size: number }) {
  const { c } = useTheme();
  const height = (width * 232) / 200;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} aria-hidden><Path d={archPath(width, height, 0, 0, 10)} fill={c.tone('#064E3B')} /></Svg>
      <Arabic font="arabicBold" center size={size} line={1.7} color={c.gold} style={{ marginTop: height * 0.14 }}>{text}</Arabic>
    </View>
  );
}

/** Everything for children, and for parents who learn with them. */
export function Kids({ root }: { root?: boolean }) {
  const { c } = useTheme();
  const { width } = useSize();
  const { children, who } = useApp((s) => s.kids);
  const done = useDone();
  const [parents, setParents] = useState(false);
  const n = width > 560 ? 3 : 2;
  const room = Math.floor((width - 40 - (n - 1) * 14) / n);
  const art = Math.min(132, room - 32);
  const known = (kind: string) => done.filter((x) => x.startsWith(`${kind}/`)).length;
  const doors: { title: string; to: string; art: React.ReactNode; kind?: string; all?: number }[] = [
    { title: 'Stories', to: '/kids/stories', art: <KidScene scene="flood" width={art} />, kind: 'story', all: STORIES.length },
    { title: 'The Arabic letters', to: '/kids/letters', art: <Written text="ا ب ت" width={art} size={Math.round(art * 0.25)} />, kind: 'letter', all: LETTERS.length },
    { title: 'Short surahs', to: '/kids/surahs', art: <Written text="قُرْآن" width={art} size={Math.round(art * 0.27)} />, kind: 'surah', all: KID_SURAHS.length },
    { title: 'My first duas', to: '/kids/duas', art: <Figure picture="asking" width={art} />, kind: 'dua', all: KID_DUAS.length },
    { title: 'Learn wudu', to: '/guide/walk?what=wudu', art: <Figure picture="arms" width={art} /> },
    { title: 'Learn to pray', to: '/guide/walk?what=prayer', art: <Figure picture="sujud" width={art} /> },
  ];
  return (
    <Page root={root} title={t('Kids')} right={<IconBtn icon="users-three" label={t('For parents')} onPress={() => setParents(true)} />}>
      {children.length > 1 && (
        <View style={styles.chips}>
          {children.map((x, i) => <Chip key={x.id} label={x.name || t('Child {n}', { n: i + 1 })} on={x.id === who} onPress={() => patch('kids', { who: x.id })} />)}
        </View>
      )}
      <Deeds />
      <Section title={t('Learn and discover')}>
        <View style={styles.doors}>
          {doors.map((d) => (
            <Card key={d.to} onPress={() => router.push(d.to as Href)} label={d.kind ? `${t(d.title)}, ${t('{n} of {all}', { n: known(d.kind), all: d.all! })}` : t(d.title)} style={[styles.door, { width: room }]}>
              {d.art}
              <Txt kind="strong" center fit={room - 24} style={{ marginTop: 4 }}>{t(d.title)}</Txt>
              {d.kind ? (
                <View style={styles.far}>
                  <View style={{ flex: 1 }}><Progress value={known(d.kind) / d.all!} color={c.gold} /></View>
                  <Txt kind="tiny">{t('{n} of {all}', { n: known(d.kind), all: d.all! })}</Txt>
                </View>
              ) : null}
            </Card>
          ))}
        </View>
        <Btn kind="soft" icon="star-and-crescent" title={t('What do you know? Play the quiz')} onPress={() => router.push('/kids/quiz' as Href)} style={{ marginTop: 16 }} />
      </Section>
      <Sheet open={parents} onClose={() => setParents(false)} title={t('For parents')}><Parents /></Sheet>
    </Page>
  );
}

/** Good deeds of today. Each one lights a window. Days that were missed are never counted. */
function Deeds() {
  const { c } = useTheme();
  const { width } = useSize();
  const { date, deeds } = useDeeds();
  const room = (width - 40 - 24) / (width > 600 ? 8 : 4);
  const all = deeds.length === DEEDS.length;
  return (
    <Wall height={260} style={styles.deeds}>
      <Txt kind="heading" color={c.onWall} accessibilityRole="header">{t('My good deeds today')}</Txt>
      <Txt kind="small" color={c.onWallSoft} accessibilityLiveRegion="polite">{all ? t('All the windows are lit. May Allah accept it from you!') : t('Tap a window to light it.')}</Txt>
      <View style={styles.windows}>
        {DEEDS.map((d) => {
          const on = deeds.includes(d.id);
          return (
            <Press key={d.id} quiet onPress={() => { if (toggleDeed(date, d.id)) knock(); else tick(); }} accessibilityRole="checkbox" accessibilityLabel={t(d.label)} accessibilityState={{ checked: on }} aria-checked={on} style={[styles.deed, { width: room }]}>
              <View style={styles.window}>
                <Svg width={54} height={62} style={StyleSheet.absoluteFill} aria-hidden>
                  <Path d={archPath(51, 59, 1.5, 1.5, 6)} fill={on ? c.gold : '#FFFFFF17'} stroke={on ? c.gold : c.onWallSoft} strokeOpacity={on ? 1 : 0.5} strokeWidth={1.5} />
                </Svg>
                <View style={{ marginTop: 14 }}><Icon name={d.icon} size={24} color={on ? c.onGold : c.onWall} /></View>
              </View>
              <Txt kind="tiny" center most={1.3} fit={room - 4} color={on ? c.gold : c.onWallSoft}>{t(d.label)}</Txt>
            </Press>
          );
        })}
      </View>
    </Wall>
  );
}

function Parents() {
  const { c } = useTheme();
  const children = useApp((s) => s.kids.children);
  const [sure, setSure] = useState<string | null>(null);
  return (
    <View style={{ gap: 16 }}>
      <Txt>{t('Nothing here rings, and no missed day is counted. What your child does stays on this phone.')}</Txt>
      <View style={{ gap: 4 }}>
        <Txt>{t('The Prophet ﷺ told parents to teach their children the prayer from the age of seven.')}</Txt>
        <Source>Abu Dawud 495</Source>
      </View>
      <View style={{ gap: 4 }}>
        <Txt>{t('He kissed his grandson al-Hasan, and said that whoever shows no mercy will be shown no mercy.')}</Txt>
        <Source>Sahih al-Bukhari 5997</Source>
      </View>
      <Txt kind="heading" accessibilityRole="header">{t('Your children')}</Txt>
      {children.map((x, i) => (
        <View key={x.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
            <View style={{ flex: 1 }}><Field label={t('Child {n}', { n: i + 1 })} placeholder={t('Name')} value={x.name} onChangeText={(name) => nameChild(x.id, name)} /></View>
            {children.length > 1 && <IconBtn icon="trash" label={t('Remove')} color={c.danger} onPress={() => setSure(x.id)} style={{ marginBottom: 3 }} />}
          </View>
          {sure === x.id && children.length > 1 && <Btn kind="danger" title={t('Remove this child and what they learned?')} onPress={() => { removeChild(x.id); setSure(null); }} />}
        </View>
      ))}
      <Btn kind="soft" icon="plus" title={t('Add a child')} onPress={addChild} />
      <Txt kind="small" style={{ fontFamily: F.text }}>{t('Under More, First page and buttons, you can put Kids at the bottom of the screen.')}</Txt>
      <Txt kind="small" style={{ fontFamily: F.text }}>{t('The stories are told in our own simple words. Each page names the ayah or hadith it is from. If you find a mistake, please tell us.')}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4, marginBottom: 12 },
  deeds: { paddingHorizontal: 12, gap: 4, marginTop: 6, alignItems: 'center' },
  windows: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, rowGap: 14, alignSelf: 'stretch' },
  deed: { alignItems: 'center', gap: 5 },
  window: { width: 54, height: 62, alignItems: 'center', justifyContent: 'center' },
  doors: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  door: { alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 16, paddingBottom: 14 },
  far: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch', marginTop: 'auto' },
});
