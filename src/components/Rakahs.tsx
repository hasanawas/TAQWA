import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { count, t } from '../i18n';
import { ALOUD, FARD } from '../lib/guide.ts';
import { PRAYERS, type Prayer } from '../lib/prayer.ts';
import { useNames } from '../state/clock';
import { useTheme } from '../theme';
import { archPath } from './Arch';
import { Box, Choice, Divider, Txt } from './ui';

type Kind = 'fard' | 'sunnah' | 'free' | 'witr';
type Row = { p: Prayer; name: string; aloud: string; groups: [Kind, number][] };
const KINDS: Record<Kind, string> = { fard: 'Obligatory', sunnah: 'Sunnah', free: 'Sunnah, if you wish', witr: 'Witr' };
// How many are prayed before and after, as in src/lib/sunnah.ts.
const AROUND: Record<Prayer, { before: [Kind, number][]; after: [Kind, number][] }> = {
  fajr: { before: [['sunnah', 2]], after: [] },
  dhuhr: { before: [['sunnah', 4]], after: [['sunnah', 2]] },
  asr: { before: [['free', 4]], after: [] },
  maghrib: { before: [], after: [['sunnah', 2]] },
  isha: { before: [], after: [['sunnah', 2], ['witr', 3]] },
};

/** One rak'ah as a small window. */
function One({ kind }: { kind: Kind }) {
  const { c } = useTheme();
  const full = kind === 'fard';
  return (
    <Svg width={20} height={26} viewBox="0 0 20 26" aria-hidden>
      <Path d={archPath(17, 23, 1.5, 1.5, 2)} fill={full ? (c.dark ? c.tone('#0B6B50') : c.primary) : 'transparent'} stroke={full ? (c.dark ? c.tone('#0B6B50') : c.primary) : c.dark ? c.soft : c.primary} strokeWidth={1.5} strokeDasharray={kind === 'free' ? '2.5 2.5' : undefined} />
      {(full || kind === 'witr') && <Circle cx={10} cy={15.5} r={full ? 3.2 : 2.6} fill={full ? c.gold : c.dark ? c.gold : c.primary} />}
    </Svg>
  );
}

export const RakahWindows = ({ n, kind = 'fard' }: { n: number; kind?: Kind }) => <View style={{ flexDirection: 'row', gap: 3 }}>{Array.from({ length: n }, (_, j) => <One key={j} kind={kind} />)}</View>;

export function Rakahs() {
  const names = useNames();
  const [when, setWhen] = useState<'home' | 'friday' | 'away'>('home');
  const rows: Row[] = PRAYERS.map((p) => {
    const jumuah = when === 'friday' && p === 'dhuhr';
    const away = when === 'away';
    const fard: [Kind, number] = ['fard', jumuah || (away && FARD[p] === 4) ? 2 : FARD[p]];
    const before = jumuah || (away && p !== 'fajr') ? [] : AROUND[p].before;
    const after: [Kind, number][] = jumuah ? [['sunnah', 4]] : away ? AROUND[p].after.filter(([k]) => k === 'witr') : AROUND[p].after;
    return {
      p, name: names[jumuah ? 'jumuah' : p], groups: [...before, fard, ...after],
      aloud: jumuah ? t('Aloud') : !ALOUD.includes(p) ? t('Quietly') : p === 'fajr' || (away && p === 'isha') ? t('Aloud') : t('First two aloud'),
    };
  });
  const used = (Object.keys(KINDS) as Kind[]).filter((k) => rows.some((r) => r.groups.some(([x]) => x === k)));
  return (
    <View style={{ marginTop: 20 }}>
      <Choice label={t('When')} value={when} onChange={setWhen} options={[{ id: 'home', label: t('At home') }, { id: 'friday', label: t('On Friday') }, { id: 'away', label: t('On a journey') }]} />
      <View style={styles.legend}>
        {used.map((k) => <View key={k} style={styles.key}><One kind={k} /><Txt kind="small">{t(KINDS[k])}</Txt></View>)}
      </View>
      <Box>
        {rows.map((r, i) => (
          <View key={r.p} accessible accessibilityLabel={`${r.name}: ${r.groups.map(([k, n]) => `${count(n, "1 rak'ah", "{n} rak'ahs")} ${t(KINDS[k]).toLowerCase()}`).join(', ')}. ${r.aloud}`} style={styles.row}>
            {i > 0 && <Divider />}
            <View style={{ width: 92 }}>
              <Txt kind="strong">{r.name}</Txt>
              <Txt kind="tiny">{r.aloud}</Txt>
            </View>
            <View style={styles.windows}>
              {r.groups.map(([k, n], g) => <RakahWindows key={g} n={n} kind={k} />)}
            </View>
          </View>
        ))}
      </Box>
      <Txt kind="small" style={{ marginTop: 14 }}>
        {when === 'away' ? t('On a journey, the Prophet ﷺ still prayed the two before Fajr and Witr (Sahih Muslim 680, Sahih al-Bukhari 1098). Other voluntary prayers are up to you.') : t('From left to right, in the order you pray them. Some pray two before Dhuhr, and Witr can be 1, 3 or another odd number.')}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6, marginTop: 18, marginBottom: 14 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 68, paddingHorizontal: 16, paddingVertical: 10 },
  windows: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: 11, rowGap: 6 },
});
