// The choices behind the prayer times, used in the welcome steps and in the settings.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { ZONES, zoneOf } from '../lib/lanka.ts';
import { asrInUse, METHODS, methodInUse, TIMES, timesFor, zoneInUse, type Calc } from '../lib/prayer.ts';
import { clockText } from '../lib/time.ts';
import { use24, useNames, type Now } from '../state/clock';
import { patch, useApp } from '../state/store';
import { useTheme } from '../theme';
import { Pick, Row, Sheet, Txt } from './ui';

/** The six times of a day, two lines of three. */
export function TimesGrid({ now, onWall }: { now: Now; onWall?: boolean }) {
  const { c } = useTheme();
  const names = useNames();
  const h24 = use24();
  return (
    <View style={styles.grid}>
      {TIMES.map((k) => {
        const [time, half] = clockText(now.today[k], now.place.tz, h24);
        return (
          <View key={k} style={styles.cell} accessible accessibilityLabel={`${names[k]}, ${time} ${half}`}>
            <Txt kind="small" color={onWall ? c.onWallSoft : c.soft}>{names[k]}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
              <Txt kind="number" size={22} most={h24 ? 1.3 : 1.1} color={onWall ? c.onWall : c.text}>{time}</Txt>
              {half ? <Txt kind="tiny" most={1.1} color={onWall ? c.onWallSoft : c.soft}>{half}</Txt> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export const methodName = (id: string) => (id === 'custom' ? t('My own angles') : t(METHODS.find((m) => m.id === id)?.name ?? id));

export function MethodRow({ now, first }: { now: Now; first?: boolean }) {
  const calc = useApp((s) => s.calc);
  const [open, setOpen] = useState(false);
  const auto = methodInUse({ ...calc, method: 'auto' }, now.place);
  return (
    <>
      <Row first={first} title={t('Calculation method')} hint={calc.method === 'auto' ? t('Automatic: {name}', { name: methodName(auto) }) : methodName(calc.method)} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Calculation method')}>
        <Txt kind="small" style={{ marginBottom: 6 }}>{t('Methods differ in the angle of the sun at Fajr and Isha. Choose the one your mosque follows.')}</Txt>
        <Pick
          options={[
            { id: 'auto', label: t('Automatic'), hint: t('Follows your country. Now: {name}', { name: methodName(auto) }) },
            ...METHODS.map((m) => ({ id: m.id, label: t(m.name), hint: t(m.where) })),
            { id: 'custom', label: t('My own angles'), hint: t('Set the angles for Fajr and Isha yourself') },
          ]}
          value={calc.method}
          onChange={(method) => { patch('calc', { method }); setOpen(false); }}
        />
      </Sheet>
    </>
  );
}

/** Sri Lanka has a timetable for each zone. Shown only there. */
export function ZoneRow({ now }: { now: Now }) {
  const calc = useApp((s) => s.calc);
  const [open, setOpen] = useState(false);
  const zone = zoneInUse(calc, now.place);
  if (!zone) return null;
  const own = zoneOf(now.place.lat, now.place.lon);
  return (
    <>
      <Row title={t('Zone')} hint={t(ZONES[zone - 1].name)} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Zone')}>
        <Txt kind="small" style={{ marginBottom: 6 }}>{t('Mosques in one zone share a timetable. If you live near a border, choose the one your mosque uses.')}</Txt>
        <Pick
          options={[
            { id: '0', label: t('Automatic'), hint: t('From your place. Now: {name}', { name: t(ZONES[own - 1].name) }) },
            ...ZONES.map((z, i) => ({ id: String(i + 1), label: t(z.name), hint: t('Zone {n}', { n: i + 1 }) })),
          ]}
          value={String(calc.zone)}
          onChange={(id) => { patch('calc', { zone: Number(id) }); setOpen(false); }}
        />
      </Sheet>
    </>
  );
}

/** Asr begins earlier or later depending on the school. Both times are shown, so the right one is easy to recognize. */
export function AsrChoice({ now }: { now: Now }) {
  const calc = useApp((s) => s.calc);
  const h24 = use24();
  const at = (asr: Calc['asr']) => clockText(timesFor(now.place, now.day, { ...calc, asr }).asr, now.place.tz, h24).join(' ').trim();
  return (
    <Pick
      options={[
        { id: 'standard', label: t('Asr at {time}', { time: at('standard') }), hint: t("Shafi'i, Maliki and Hanbali schools") },
        { id: 'hanafi', label: t('Asr at {time}', { time: at('hanafi') }), hint: t('Hanafi school') },
      ]}
      value={asrInUse(calc, now.place)}
      onChange={(asr) => patch('calc', { asr })}
    />
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  cell: { width: '33.33%', gap: 1 },
});
