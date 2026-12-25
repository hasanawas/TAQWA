import { router } from 'expo-router';
import { View } from 'react-native';
import { AsrChoice, MethodRow, TimesGrid, ZoneRow } from '../../components/calc';
import { NoPlace } from '../../components/NoPlace';
import { Btn, Note, Page, Pick, Row, Section, Stepper, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { defaultCalc, PRAYERS, TIMES, type Calc } from '../../lib/prayer.ts';
import { useNames, useNow } from '../../state/clock';
import { countryName } from '../../state/places';
import { patch, set, useApp } from '../../state/store';
import { placeName } from '../../lib/cities.ts';
import { useTheme } from '../../theme';

const minutes = (n: number) => t('{n} min', { n: n > 0 ? `+${n}` : n });

export default function TimesSettings() {
  const { c } = useTheme();
  const now = useNow();
  const calc = useApp((s) => s.calc);
  const names = useNames();
  if (!now) return <NoPlace title={t('How times are calculated')} />;
  const custom = (change: Partial<Calc['custom']>) => patch('calc', { custom: { ...calc.custom, ...change } });
  const changed = JSON.stringify(calc) !== JSON.stringify(defaultCalc);
  return (
    <Page title={t('How times are calculated')}>
      <View style={{ backgroundColor: c.wall, borderRadius: 18, padding: 18, marginTop: 8, gap: 12 }}>
        <Txt kind="small" color={c.onWallSoft}>{t('Today in {place}', { place: [placeName(now.place), countryName(now.place)].filter(Boolean).join(', ') })}</Txt>
        <TimesGrid now={now} onWall />
      </View>
      <Section>
        <MethodRow now={now} first />
        <ZoneRow now={now} />
        {calc.method === 'custom' && (
          <>
            <Row title={t('Fajr angle')} hint={t('Degrees of the sun below the horizon')} right={<Stepper label={t('Fajr angle')} value={calc.custom.fajr} min={9} max={22} step={0.5} show={(n) => `${n}°`} onChange={(fajr) => custom({ fajr })} />} />
            <Row title={t('Isha')} hint={calc.custom.ishaMinutes ? t('A fixed time after Maghrib') : t('By the angle of the sun')} right={calc.custom.ishaMinutes ? <Stepper label={t('Isha')} value={calc.custom.ishaMinutes} min={5} max={150} step={5} show={(n) => t('{n} min', { n })} onChange={(ishaMinutes) => custom({ ishaMinutes })} /> : <Stepper label={t('Isha')} value={calc.custom.isha} min={9} max={22} step={0.5} show={(n) => `${n}°`} onChange={(isha) => custom({ isha })} />} />
            <Row title={calc.custom.ishaMinutes ? t('Use an angle for Isha') : t('Use minutes after Maghrib for Isha')} onPress={() => custom({ ishaMinutes: calc.custom.ishaMinutes ? 0 : 90 })} />
          </>
        )}
      </Section>
      <Section title={t('When does Asr begin?')}><AsrChoice now={now} /></Section>
      <Section title={t('Move a time')}>
        <Txt kind="small">{t('Add or take away minutes until each time matches your mosque.')}</Txt>
        {TIMES.map((k, i) => <Row key={k} first={i === 0} title={names[k]} right={<Stepper label={names[k]} value={calc.adjust[k]} min={-60} max={60} show={minutes} onChange={(n) => patch('calc', { adjust: { ...calc.adjust, [k]: n } })} />} />)}
        <Txt kind="small" style={{ marginTop: 10 }}>{t('High up in a tower you see the sun for longer. From about the 6th floor, take 1 minute from Fajr and sunrise and add 1 to Maghrib and Isha. From about the 35th floor, 2 minutes.')}</Txt>
      </Section>
      <Section title={t("Jama'ah times")}>
        <Txt kind="small">{t('The times your mosque prays together.')}</Txt>
        {PRAYERS.map((p, i) => <JamaahRow key={p} p={p} first={i === 0} />)}
      </Section>
      <Section title={t('In the far north and south')}>
        <Txt kind="small">{t('Above about 48° latitude the night can be too short for the usual Fajr and Isha. This decides what happens then.')}</Txt>
        <Pick<Calc['highLatitude']>
          options={[
            { id: 'auto', label: t('Automatic'), hint: t('Picks the rule that suits your latitude') },
            { id: 'middle', label: t('Middle of the night'), hint: t('Fajr and Isha never cross the middle of the night') },
            { id: 'seventh', label: t('A seventh of the night'), hint: t('Isha in the first seventh, Fajr in the last') },
            { id: 'angle', label: t('By the angle'), hint: t('A part of the night in proportion to the angle') },
          ]}
          value={calc.highLatitude}
          onChange={(highLatitude) => patch('calc', { highLatitude })}
        />
      </Section>
      <Note>{t('Times are worked out on your phone from the position of the sun. Your mosque may add a few minutes of safety. If in doubt, follow your mosque.')}</Note>
      {changed && <Btn title={t('Go back to automatic')} kind="soft" icon="arrow-counter-clockwise" onPress={() => set({ calc: defaultCalc })} style={{ marginTop: 20 }} />}
    </Page>
  );
}

function JamaahRow({ p, first }: { p: (typeof PRAYERS)[number]; first: boolean }) {
  const names = useNames();
  const j = useApp((s) => s.jamaah[p]);
  return <Row first={first} title={names[p]} value={j?.on ? t('On') : t('Off')} onPress={() => router.push(`/prayer/${p}`)} />;
}
