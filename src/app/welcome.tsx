import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME } from '../brand';
import { Lattice, Wall } from '../components/Lattice';
import { archPath, Door } from '../components/Arch';
import { AsrChoice, MethodRow, TimesGrid } from '../components/calc';
import { Icon, type IconName } from '../components/Icon';
import { Logo } from '../components/Logo';
import { PlaceFinder } from '../components/PlaceFinder';
import { StatusInk } from '../components/StatusInk';
import { Arabic, Box, Btn, IconBtn, Note, Pick, Press, Section, Txt } from '../components/ui';
import { LANGUAGES, t } from '../i18n';
import { PRAYERS } from '../lib/prayer.ts';
import { column, useMenu, useSize } from '../native/size';
import { askToBeExact, askToNotify, mayBeExact, RINGS } from '../native/sync';
import { useNow } from '../state/clock';
import { chooseLanguage, languageOf } from '../state/language';
import { choosePlace, countryName } from '../state/places';
import { set, useApp } from '../state/store';
import { placeName } from '../lib/cities.ts';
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
}

/** Asks for what the phone has to allow. Answers false when exact times are still missing. */
async function allowed(level: Level) {
  if (level === 'none') return true;
  try {
    return !(await askToNotify()) || (await mayBeExact());
  } catch {
    return true; // The reminders page says what is missing.
  }
}

export default function Welcome() {
  const [step, setStep] = useState(0);
  const [level, setLevel] = useState<Level>('five');
  if (step === 0) return <Hello onNext={() => setStep(1)} />;
  return (
    <Step step={step} onBack={() => setStep(step - 1)} onSkip={() => finish(step > 3 ? level : undefined)}>
      {step === 1 && <Where onNext={() => setStep(2)} />}
      {step === 2 && <Times onNext={() => setStep(3)} />}
      {step === 3 && <HowMuch level={level} setLevel={setLevel} onNext={() => void allowed(level).then((ok) => (ok ? finish(level) : setStep(4)))} />}
      {step === 4 && <OnTheMinute onNext={() => finish(level)} />}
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
  const { height } = useSize();
  const gap = height < 700 ? 14 : 22;
  // The picture gets the room that the words leave, so that a phone shows all of them at once. These are the heights in English, until they are measured.
  const [tall, setTall] = useState({ page: height - insets.bottom - 134, top: 95, words: 236 });
  const measure = (part: keyof typeof tall) => (e: LayoutChangeEvent) => {
    const now = Math.round(e.nativeEvent.layout.height);
    setTall((x) => (x[part] === now ? x : { ...x, [part]: now }));
  };
  const room = tall.page - tall.top - tall.words - insets.top - 4 * gap;
  const w = Math.round(Math.max(100, Math.min(214, room / 1.224)));
  return (
    <View style={{ flex: 1, backgroundColor: c.wall }}>
      <StatusInk onWall />
      <Lattice height={480} />
      <ScrollView onLayout={measure('page')} contentContainerStyle={[column, styles.hello, { gap, paddingTop: insets.top + gap, paddingBottom: gap }]} showsVerticalScrollIndicator={false}>
        <View onLayout={measure('top')} style={{ gap: 10 }}>
          {LANGUAGES.length > 1 && <Languages />}
          <Arabic center size={23} line={1.8} color={c.onWallSoft} accessibilityLabel={t('In the name of Allah, the Most Gracious, the Most Merciful')}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Arabic>
        </View>
        <View style={[styles.arch, { width: w, height: w * 1.224, gap: w * 0.055, paddingTop: w * 0.2 }]}>
          <Svg width={w} height={w * 1.224} viewBox="0 0 214 262" style={StyleSheet.absoluteFill}>
            <Path d={archPath(212, 260, 1, 1, 10)} fill={c.tone('#0B6B50')} />
          </Svg>
          <Logo height={w * 0.3} body="#FAF8F0" dots="#D6B56D" />
          <Txt size={w * 0.1} most={1.2} color="#FAF8F0" style={{ fontFamily: F.title }}>{APP_NAME}</Txt>
        </View>
        <View onLayout={measure('words')} style={{ gap }}>
          <View style={{ gap: 6 }}>
            <Txt kind="title" center color={c.onWall} accessibilityRole="header">{t('Assalamu alaikum')}</Txt>
            <Txt center color={c.onWallSoft}>{t('Prayer times, Quran, duas and gentle reminders, to make your day as a Muslim easier.')}</Txt>
          </View>
          <View style={{ gap: 12, alignSelf: 'center', maxWidth: '100%' }}>
            {PROMISES.map(([icon, text]) => (
              <View key={text} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Icon name={icon} size={21} color={c.onWallSoft} />
                <Txt kind="small" color={c.onWall} style={{ flexShrink: 1 }}>{t(text)}</Txt>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={[styles.begin, { paddingBottom: insets.bottom + 12 }]}>
        <Btn title={t('Bismillah, begin')} kind="gold" onPress={onNext} />
        <Btn title={t('Look around first')} kind="wall" onPress={() => finish()} />
      </View>
    </View>
  );
}

/** Each language in its own letters, so that everyone finds theirs. */
function Languages() {
  const { c } = useTheme();
  const now = languageOf(useApp((s) => s.language));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('Language')} style={styles.languages}>
      {LANGUAGES.map(({ id, name }) => (
        <Press key={id} accessibilityRole="radio" accessibilityState={{ checked: id === now }} aria-checked={id === now} onPress={() => chooseLanguage(id)} style={[styles.language, id === now && { backgroundColor: c.wallRaised }]}>
          <Txt kind="small" color={id === now ? c.onWall : c.onWallSoft} style={{ fontFamily: F.strong }}>{name}</Txt>
        </Press>
      ))}
    </View>
  );
}

/** The frame of the three questions: a doorway for each, lit when it is answered. */
function Step({ step, onBack, onSkip, children }: { step: number; onBack: () => void; onSkip: () => void; children: React.ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      <View style={[column, styles.top, { paddingTop: insets.top + 8 }]}>
        <IconBtn icon="arrow-left" label={t('Back')} onPress={onBack} />
        <View style={styles.doors} accessible accessibilityLabel={t('Step {n} of 3', { n: Math.min(step, 3) })}>
          {[1, 2, 3].map((n) => <Door key={n} size={26} mark={n < step ? 'done' : undefined} open={n === step} />)}
        </View>
        <Press onPress={onSkip} style={styles.skip}><Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{t('Skip')}</Txt></Press>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[column, { paddingHorizontal: 20, paddingTop: 14, paddingBottom: insets.bottom + 28, flexGrow: 1 }]}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** On a phone the button stands at the bottom, where the thumb is. Elsewhere it stays near the words. */
function Gap() {
  return <View style={{ flexGrow: useMenu() === 'bottom' ? 1 : 0, minHeight: 24 }} />;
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
  const now = useNow();
  if (!now) return null;
  return (
    <>
      <Txt kind="title" accessibilityRole="header">{t('Do these times look right?')}</Txt>
      <Txt kind="small" style={{ marginTop: 6, marginBottom: 18 }}>{t('Today in {place}. Compare them with your mosque.', { place: [placeName(now.place), countryName(now.place)].filter(Boolean).join(', ') })}</Txt>
      <Wall height={150}><TimesGrid now={now} onWall /></Wall>
      <Section box title={t('When does Asr begin for you?')}><AsrChoice now={now} /></Section>
      <Section box style={{ marginTop: 16 }}><MethodRow now={now} first /></Section>
      <Note>{t('Is your mosque a few minutes different? You can move each prayer later by tapping it.')}</Note>
      <Btn title={t('They look right')} onPress={onNext} style={{ marginTop: 24 }} />
    </>
  );
}

function HowMuch({ level, setLevel, onNext }: { level: Level; setLevel: (l: Level) => void; onNext: () => void }) {
  const place = useApp((s) => s.place);
  return (
    <>
      <Txt kind="title" accessibilityRole="header">{t('How much should I remind you?')}</Txt>
      <Txt kind="small" style={{ marginTop: 6, marginBottom: 16 }}>{t('Choose less if you are not sure. You can add, change or silence every reminder later.')}</Txt>
      <Box>
        <Pick<Level>
          options={[
            { id: 'none', label: t('Not at all'), hint: t('No notifications. You open the app when you want to') },
            { id: 'five', label: t('The five prayers'), hint: t('5 a day, when each prayer begins') },
            { id: 'more', label: t('The five prayers and a little more'), hint: t('8 a day. Also a hadith, and the morning and evening adhkar') },
          ]}
          value={level}
          onChange={setLevel}
        />
      </Box>
      {!RINGS && <Note icon="device-mobile">{t('You are looking at the web version. Reminders ring only in the phone app.')}</Note>}
      <Gap />
      <Btn title={place ? t('Open {app}', { app: APP_NAME }) : t('Finish')} onPress={onNext} />
    </>
  );
}

/** Only on Android, where exact times need a switch in the phone's settings. */
function OnTheMinute({ onNext }: { onNext: () => void }) {
  return (
    <>
      <Txt kind="title" accessibilityRole="header">{t('Ring on the exact minute?')}</Txt>
      <Txt style={{ marginTop: 10 }}>{t('To save battery, Android may ring a reminder up to an hour late. For a prayer time, that is too late.')}</Txt>
      <Txt style={{ marginTop: 12 }}>{t('The next button opens a page of your phone with one switch. Turn it on, then come back.')}</Txt>
      <Gap />
      <Btn title={t('Allow exact times')} onPress={() => void askToBeExact().then((ok) => ok && onNext(), onNext)} />
      <Btn title={t('Not now')} kind="plain" onPress={onNext} style={{ marginTop: 4 }} />
    </>
  );
}

const styles = StyleSheet.create({
  hello: { flexGrow: 1, paddingHorizontal: 26, justifyContent: 'space-between' },
  languages: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  language: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center' },
  arch: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  doors: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  skip: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  begin: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 4, paddingHorizontal: 26, paddingTop: 14 },
});
