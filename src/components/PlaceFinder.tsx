import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { t } from '../i18n';
import { type CityFile, placeName, searchCities } from '../lib/cities.ts';
import type { Place } from '../lib/prayer.ts';
import { loadCities, locate } from '../native/locate';
import { countryName, samePlace } from '../state/places';
import { get } from '../state/store';
import { useTheme } from '../theme';
import { Box, Btn, Row, Search, Txt } from './ui';

const PROBLEMS = {
  denied: 'Taqwa may not use your location. Allow it in the settings of your phone, or search for your town below.',
  unavailable: 'Your location could not be found. Check that it is switched on, or search for your town below.',
};

/** Finds the user's place by GPS, or by typing the name of a town. */
export function PlaceFinder({ onPick }: { onPick: (p: Place) => void }) {
  const { c } = useTheme();
  const [words, setWords] = useState('');
  const [cities, setCities] = useState<CityFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const query = useDeferredValue(words);
  useEffect(() => {
    void loadCities().then(setCities);
  }, []);
  const found = useMemo(() => (cities ? searchCities(cities, query, get().place?.country) : []), [cities, query]);
  const find = async () => {
    setBusy(true);
    setProblem(null);
    const r = await locate();
    setBusy(false);
    if ('place' in r) onPick(r.place);
    else setProblem(r.problem);
  };
  // Towns that share a name and a country are told apart by where they lie.
  const hint = (p: Place) => {
    const twin = found.filter((x) => x.name === p.name && x.country === p.country && !samePlace(x, p)).length > 0;
    const spot = `${Math.abs(p.lat).toFixed(1)}° ${p.lat < 0 ? 'S' : 'N'}, ${Math.abs(p.lon).toFixed(1)}° ${p.lon < 0 ? 'W' : 'E'}`;
    return [countryName(p), twin ? spot : ''].filter(Boolean).join(' · ') || undefined;
  };
  return (
    <View style={{ gap: 14 }}>
      <Btn title={busy ? t('Looking for you') : t('Use my location')} icon="navigation-arrow" disabled={busy} onPress={() => void find()} />
      {problem && <Txt kind="small" color={c.danger} accessibilityLiveRegion="polite">{t(PROBLEMS[problem])}</Txt>}
      <Search value={words} onChange={setWords} placeholder={t('Or search for your town')} />
      {words.trim().length > 1 && (
        <View>
          {!cities ? <ActivityIndicator color={c.primary} style={{ margin: 20 }} /> : null}
          {found.length > 0 && <Box>{found.map((p, i) => <Row key={`${p.name}${p.lat}${p.lon}`} first={i === 0} title={placeName(p)} hint={hint(p)} onPress={() => onPick(p)} />)}</Box>}
          {cities && !found.length ? <Txt kind="small" style={{ paddingVertical: 12 }}>{t('No town with that name. Try another spelling, or a larger town nearby.')}</Txt> : null}
        </View>
      )}
    </View>
  );
}
