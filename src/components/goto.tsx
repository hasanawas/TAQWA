// Choosing a place in the Quran by touching it: a surah and its ayah, a juz or a page.
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { count, rtl, t } from '../i18n';
import { fold } from '../lib/cities.ts';
import { isArabic, PAGES, readRef, skeleton, type Ayah } from '../lib/quran.ts';
import { counts, juzStart, pageAt, partsAt, refText, surahName, surahs, type Surah } from '../state/quran';
import { useSize } from '../native/size';
import { flip } from '../state/store';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Numbered } from './quran-design';
import { SurahName } from './SurahName';
import { Btn, Choice, Divider, Field, Press, Search, Sheet, Txt } from './ui';

type Go = (x: Ayah | null, page: number) => void;

export function GoTo({ s, onGo }: { /** The surah that is open now. */ s: number; onGo: Go }) {
  const [by, setBy] = useState<'surah' | 'juz' | 'page'>('surah');
  const [inside, setInside] = useState<number | null>(null);
  const to = (x: Ayah) => onGo(x, pageAt(x));
  return (
    <View style={{ gap: 14 }}>
      <Choice label={t('Go to')} options={[{ id: 'surah', label: t('Surah') }, { id: 'juz', label: t('Juz') }, { id: 'page', label: t('Page') }]} value={by} onChange={setBy} />
      {by === 'surah' ? <Surahs here={s} onPick={(n) => to({ s: n, a: 1 })} onInside={setInside} /> : by === 'juz' ? <Tiles all={30} label={(n) => t('Juz {n}', { n })} onPick={(n) => to(juzStart(n))} /> : <ByPage onGo={onGo} />}
      {/* A panel of its own, so that it begins at its top however far the list was scrolled. */}
      <Sheet open={!!inside} onClose={() => setInside(null)} title={inside ? surahName(inside) : ''}>
        {inside && (
          <>
            <Btn title={t('From the beginning')} onPress={() => to({ s: inside, a: 1 })} style={{ marginBottom: 14 }} />
            <Tiles all={counts[inside - 1]} label={(n) => t('Ayah {n}', { n })} onPick={(a) => to({ s: inside, a })} />
          </>
        )}
      </Sheet>
    </View>
  );
}

/** Finds a surah by its name in either writing, its meaning or its number. */
function fits(s: Surah, words: string) {
  const q = words.trim();
  if (!q) return true;
  if (/^\d+$/.test(q)) return String(s.n).startsWith(q);
  if (isArabic(q)) return skeleton(s.ar).includes(skeleton(q));
  const plain = (x: string) => fold(x).replace(/ /g, '');
  return plain(`${s.en}|${t(s.en)}|${s.meaning}`).includes(plain(q.replace(/^surah? /i, '')));
}

function Surahs({ here, onPick, onInside }: { here: number; onPick: (n: number) => void; onInside: (n: number) => void }) {
  const { c, scale } = useTheme();
  const wide = useSize().width / scale > 370;
  const [words, setWords] = useState('');
  const list = words.trim() ? surahs.filter((s) => fits(s, words)) : [surahs[here - 1], ...surahs];
  return (
    <View>
      <Search value={words} onChange={setWords} placeholder={t('Name or number of a surah')} />
      <View style={{ marginTop: 6 }}>
        {list.map((s, i) => (
          <View key={i} style={styles.line}>
            {i > 0 && <Divider start={54} />}
            <Press feel="row" onPress={() => onPick(s.n)} style={styles.name}>
              <Numbered n={s.n} />
              <View style={{ flex: 1 }}>
                <Txt kind="strong">{t(s.en)}</Txt>
                <Txt kind="small">{!words.trim() && !i ? t('Open now') : count(s.count, '{n} ayah', '{n} ayahs')}</Txt>
              </View>
              {!rtl() && wide && <SurahName s={s.n} size={30} most={78} color={c.primary} />}
            </Press>
            <Press feel="row" onPress={() => onInside(s.n)} accessibilityLabel={t('Choose an ayah of {name}', { name: t(s.en) })} style={[styles.ayah, { borderColor: c.line }]}>
              <Txt kind="small" color={c.primary}>{t('Ayah')}</Txt>
            </Press>
          </View>
        ))}
        {!list.length && <Txt kind="small" style={{ paddingVertical: 18 }}>{t('Nothing found. Try another word.')}</Txt>}
      </View>
    </View>
  );
}

/** A list of all surahs in which some are ticked. */
export function SurahPicks({ picked, onChange }: { picked: number[]; onChange: (next: number[]) => void }) {
  const { c } = useTheme();
  const [words, setWords] = useState('');
  // The ticked ones stand first, but a tap does not move a line away under the finger.
  const [order] = useState(() => [...picked, ...surahs.map((s) => s.n).filter((n) => !picked.includes(n))]);
  const list = order.map((n) => surahs[n - 1]).filter((s) => fits(s, words));
  return (
    <View>
      <Search value={words} onChange={setWords} placeholder={t('Name or number of a surah')} />
      <View style={{ marginTop: 6 }}>
        {list.map((s, i) => {
          const on = picked.includes(s.n);
          return (
            <Press key={s.n} feel="row" accessibilityRole="checkbox" accessibilityLabel={t(s.en)} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(flip(picked, s.n))} style={styles.pick}>
              {i > 0 && <Divider start={66} end={10} />}
              <Numbered n={s.n} />
              <Txt kind={on ? 'strong' : 'text'} style={{ flex: 1 }}>{t(s.en)}</Txt>
              <View style={[styles.tick, { borderColor: on ? c.primary : c.faint, backgroundColor: on ? c.primary : 'transparent' }]}>{on && <Icon name="check" size={14} color={c.onPrimary} />}</View>
            </Press>
          );
        })}
        {!list.length && <Txt kind="small" style={{ paddingVertical: 18 }}>{t('Nothing found. Try another word.')}</Txt>}
      </View>
    </View>
  );
}

/** Numbers to touch, from 1 up. */
function Tiles({ all, label, onPick }: { all: number; label: (n: number) => string; onPick: (n: number) => void }) {
  const { c, fs } = useTheme();
  const size = Math.max(50, fs(44));
  return (
    <View style={styles.tiles}>
      {Array.from({ length: all }, (_, i) => i + 1).map((n) => (
        <Press key={n} feel="push" onPress={() => onPick(n)} accessibilityLabel={label(n)} style={{ width: size, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.sunken }}>
          <Txt kind="number" size={16}>{String(n)}</Txt>
        </Press>
      ))}
    </View>
  );
}

function ByPage({ onGo }: { onGo: Go }) {
  const [text, setText] = useState('');
  const ref = readRef(text, counts);
  const page = /^\s*\d{1,3}\s*$/.test(text) && +text >= 1 && +text <= PAGES ? +text : null;
  const go = () => {
    if (ref) onGo(ref, pageAt(ref));
    else if (page) onGo(null, page);
  };
  return (
    <View style={{ gap: 14 }}>
      <Field label={t('A page from 1 to 604')} placeholder="45" value={text} onChangeText={setText} autoFocus inputMode={Platform.OS === 'web' ? 'numeric' : undefined} keyboardType="numbers-and-punctuation" onSubmitEditing={go} hint={ref ? refText(ref) : page ? t('Page {p}, {surah}', { p: page, surah: surahName(partsAt(page)[0].s) }) : undefined} />
      <Btn title={t('Go')} disabled={!ref && !page} onPress={go} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  // It lights up a little wider than its words.
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8, marginStart: -10, paddingHorizontal: 10, borderRadius: 12 },
  ayah: { minHeight: 44, minWidth: 58, borderRadius: 22, borderWidth: 1, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 6, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 12 },
  tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
});
