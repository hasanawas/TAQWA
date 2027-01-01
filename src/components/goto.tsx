// Choosing a place in the Quran by touching it: a surah and its ayah, a juz or a page.
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { count, rtl, t } from '../i18n';
import { fold } from '../lib/cities.ts';
import { isArabic, PAGES, readRef, skeleton, type Ayah } from '../lib/quran.ts';
import { counts, juzStart, pageAt, partsAt, refText, surahName, surahs, type Surah } from '../state/quran';
import { useTheme } from '../theme';
import { Arabic, Btn, Choice, Field, Press, Search, Sheet, Txt } from './ui';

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
  const { c } = useTheme();
  const [words, setWords] = useState('');
  const list = words.trim() ? surahs.filter((s) => fits(s, words)) : [surahs[here - 1], ...surahs];
  return (
    <View>
      <Search value={words} onChange={setWords} placeholder={t('Name or number of a surah')} />
      <View style={{ marginTop: 6 }}>
        {list.map((s, i) => (
          <View key={i} style={[styles.line, { borderTopColor: c.line }]}>
            <Press onPress={() => onPick(s.n)} style={styles.name}>
              <Txt kind="number" size={14} color={c.primary} style={{ minWidth: 30 }}>{String(s.n)}</Txt>
              <View style={{ flex: 1 }}>
                <Txt kind="strong">{t(s.en)}</Txt>
                <Txt kind="small">{!words.trim() && !i ? t('Open now') : count(s.count, '{n} ayah', '{n} ayahs')}</Txt>
              </View>
              {!rtl() && <Arabic font="arabicBold" size={19} line={1.5} color={c.primary}>{s.ar}</Arabic>}
            </Press>
            <Press onPress={() => onInside(s.n)} accessibilityLabel={t('Choose an ayah of {name}', { name: t(s.en) })} style={[styles.ayah, { backgroundColor: c.tint }]}>
              <Txt kind="small" color={c.onTint}>{t('Ayah')}</Txt>
            </Press>
          </View>
        ))}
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
        <Press key={n} onPress={() => onPick(n)} accessibilityLabel={label(n)} style={{ width: size, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.sunken }}>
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
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingVertical: 8 },
  ayah: { minHeight: 44, minWidth: 56, borderRadius: 22, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
});
