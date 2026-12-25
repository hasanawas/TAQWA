import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME } from '../brand';
import { archPath, Door } from '../components/Arch';
import { AsrChoice, MethodRow, TimesGrid } from '../components/calc';
import { Icon, type IconName } from '../components/Icon';
import { Logo } from '../components/Logo';
import { PlaceFinder } from '../components/PlaceFinder';
import { StatusInk } from '../components/StatusInk';
import { Arabic, Btn, IconBtn, Note, Pick, Press, Section, Txt } from '../components/ui';
import { t } from '../i18n';
import { PRAYERS } from '../lib/prayer.ts';
import { useSize } from '../native/size';
import { askToNotify, RINGS } from '../native/sync';
import { useNow } from '../state/clock';
import { choosePlace, countryName } from '../state/places';
import { set, useApp } from '../state/store';
import { F, useTheme } from '../theme';

type Level = 'none' | 'five' | 'more';
const FIVE: string[] = [...PRAYERS];
const EXTRA = ['hadith', 'morning', 'evening'];

function finish(level?: Level) {
  set((s) => ({
    welcomed: true,
    reminders: level ? s.reminders.map((r) => ({ ...r, on: FIVE.includes(r.id) ? level !== 'none' : EXTRA.includes(r.id) ? level === 'more' : r.on })) : s.reminders,
  }));
  router.replace('/');
  if (level && level !== 'none') void askToNotify();
}

export default function Welcome() {
  const [step, setStep] = useState(0);
  const [level, setLevel] = useState<Level>('five');
  if (step === 0) return <Hello onNext={() => setStep(1)} />;
  return (
    <Step step={step} onBack={() => setStep(step - 1)}>
      {step === 1 && <Where onNext={() => setStep(2)} />}
      {step === 2 && <Times onNext={() => setStep(3)} />}
      {step === 3 && <HowMuch level={level} setLevel={setLevel} />}
    </Step>
  );
}

const PROMISES: [IconName, string][] = [
  ['heart', 'Free for everyone, with no ads'],
  ['lock-simple', 'No account. Everything stays on your phone'],
  ['bell-slash', 'It is quiet unless you ask it to remind you'],
  ['sliders-horizontal', 'You can change everything'],
];

function Hello({ onNext }: { onNext: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const w = Math.round(Math.min(214, useSize().height * 0.25));
  return (
    <View style={{ flex: 1, backgroundColor: c.wall }}>
      <StatusInk onWall />
      <ScrollView contentContainerStyle={[styles.hello, { paddingTop: insets.top + 24 }]} showsVerticalScrollIndicator={false}>
        <Arabic center size={23} line={1.8} color={c.onWallSoft} accessibilityLabel={t('In the name of Allah, the Most Gracious, the Most Merciful')}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Arabic>
        <View style={[styles.arch, { width: w, height: w * 1.224, gap: w * 0.055, paddingTop: w * 0.2 }]}>
          <Svg width={w} height={w * 1.224} viewBox="0 0 214 262" style={StyleSheet.absoluteFill}>
            <Path d={archPath(212, 260, 1, 1, 10)} fill="#0B6B50" />
          </Svg>
          <Logo height={w * 0.3} body="#FAF8F0" dots="#D6B56D" />
          <Txt size={w * 0.1} most={1.2} color="#FAF8F0" style={{ fontFamily: F.title }}>{APP_NAME}</Txt>
        </View>
        <View style={{ gap: 6 }}>
          <Txt kind="title" center color={c.onWall} accessibilityRole="header">{t('Assalamu alaikum')}</Txt>
          <Txt center color={c.onWallSoft}>{t('Prayer times, Quran, duas and gentle reminders, to make your day as a Muslim easier.')}</Txt>
        </View>
        <View style={{ gap: 12, alignSelf: 'center' }}>
          {PROMISES.map(([icon, text]) => (
            <View key={text} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Icon name={icon} size={21} color={c.onWallSoft} />
              <Txt kind="small" color={c.onWall} style={{ flexShrink: 1 }}>{t(text)}</Txt>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ gap: 4, paddingHorizontal: 26, paddingTop: 14, paddingBottom: insets.bottom + 12 }}>
        <Btn title={t('Bismillah, begin')} kind="gold" onPress={onNext} />
        <Btn title={t('Look around first')} kind="wall" onPress={() => finish()} />
      </View>
    </View>
  );
}

/** The frame of the three questions: a doorway for each, lit when it is answered. */
function Step({ step, onBack, children }: { step: number; onBack: () => void; children: React.ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <IconBtn icon="arrow-left" label={t('Back')} onPress={onBack} />
        <View style={styles.doors} accessible accessibilityLabel={t('Step {n} of 3', { n: step })}>
          {[1, 2, 3].map((n) => <Door key={n} size={26} mark={n < step ? 'done' : undefined} open={n === step} />)}
        </View>
        <Press onPress={() => finish()} style={styles.skip}><Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{t('Skip')}</Txt></Press>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: insets.bottom + 28, flexGrow: 1 }}>
        {children}
      </ScrollView>
    </View>
  );
}

function Where({ onNext }: { onNext: () => void }) {
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 6 }}>
        <Txt kind="title" accessibilityRole="header">{t('Where are you?')}</Txt>
        <Txt kind="small">{t('Prayer times and the Qibla depend on your place. It is kept on your phone and never sent anywhere.')}</Txt>
      </View>
      <PlaceFinder onPick={(p) => { choosePlace(p); onNext(); }} />
    </View>
  );
}

function Times({ onNext }: { onNext: () => void }) {
  const { c } = useTheme();
  const now = useNow();
  if (!now) return null;
  return (
    <>
      <Txt kind="title" accessibilityRole="header">{t('Do these times look right?')}</Txt>
      <Txt kind="small" style={{ marginTop: 6, marginBottom: 18 }}>{t('Today in {place}. Compare them with your mosque.', { place: [now.place.name, countryName(now.place)].filter(Boolean).join(', ') })}</Txt>
      <View style={[styles.wall, { backgroundColor: c.wall }]}><TimesGrid now={now} onWall /></View>
      <Section title={t('When does Asr begin for you?')}><AsrChoice now={now} /></Section>
      <Section><MethodRow now={now} first /></Section>
      <Note>{t('Is your mosque a few minutes different? You can move each prayer later by tapping it.')}</Note>
      <Btn title={t('They look right')} onPress={onNext} style={{ marginTop: 24 }} />
    </>
  );
}

function HowMuch({ level, setLevel }: { level: Level; setLevel: (l: Level) => void }) {
  const place = useApp((s) => s.place);
  return (
    <>
      <Txt kind="title" accessibilityRole="header">{t('How much should I remind you?')}</Txt>
      <Txt kind="small" style={{ marginTop: 6, marginBottom: 10 }}>{t('Choose less if you are not sure. You can add, change or silence every reminder later.')}</Txt>
      <Pick<Level>
        options={[
          { id: 'none', label: t('Not at all'), hint: t('No notifications. You open the app when you want to') },
          { id: 'five', label: t('The five prayers'), hint: t('5 a day, when each prayer begins') },
          { id: 'more', label: t('The five prayers and a little more'), hint: t('8 a day. Also a hadith, and the morning and evening adhkar') },
        ]}
        value={level}
        onChange={setLevel}
      />
      {!RINGS && <Note icon="device-mobile">{t('You are looking at the web version. Reminders ring only in the phone app.')}</Note>}
      <View style={{ flex: 1, minHeight: 24 }} />
      <Btn title={place ? t('Open {app}', { app: APP_NAME }) : t('Finish')} onPress={() => finish(level)} />
    </>
  );
}

const styles = StyleSheet.create({
  hello: { flexGrow: 1, paddingHorizontal: 26, paddingBottom: 12, gap: 22, justifyContent: 'space-between' },
  arch: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  doors: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  skip: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  wall: { borderRadius: 18, padding: 18 },
});
