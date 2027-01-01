import { Wall } from '../components/Lattice';
import { PlaceFinder } from '../components/PlaceFinder';
import { Btn, goBack, IconBtn, Note, Page, Row, Section, Toggle, Txt } from '../components/ui';
import { t } from '../i18n';
import type { Place } from '../lib/prayer.ts';
import { locate } from '../native/locate';
import { choosePlace, countryName, forgetPlace, samePlace } from '../state/places';
import { set, useApp } from '../state/store';
import { placeName } from '../lib/cities.ts';
import { useTheme } from '../theme';

export default function PlacePage() {
  const { c } = useTheme();
  const place = useApp((s) => s.place);
  const places = useApp((s) => s.places);
  const follow = useApp((s) => s.follow);
  const pick = (p: Place) => {
    choosePlace(p);
    goBack();
  };
  const others = places.filter((p) => !place || !samePlace(p, place));
  return (
    <Page title={t('Your place')}>
      {place && (
        <Wall height={110} style={{ gap: 2, marginTop: 6, marginBottom: 16 }}>
          <Txt kind="title" color={c.onWall}>{placeName(place)}</Txt>
          <Txt kind="small" color={c.onWallSoft}>{[countryName(place), place.gps ? t('found by GPS') : '', place.tz.replace(/_/g, ' ')].filter(Boolean).join(' · ')}</Txt>
        </Wall>
      )}
      <PlaceFinder onPick={pick} />
      {others.length > 0 && (
        <Section box title={t('Used before')}>
          {others.map((p, i) => (
            <Row key={`${p.name}${p.lat}`} first={i === 0} title={placeName(p)} hint={countryName(p)} onPress={() => pick(p)} right={<IconBtn icon="x" size={18} color={c.soft} label={t('Remove {name}', { name: placeName(p) })} onPress={() => forgetPlace(p)} />} />
          ))}
        </Section>
      )}
      <Section box>
        <Row
          first
          title={t('Follow me when I travel')}
          hint={t('Looks up your place each time you open the app')}
          right={<Toggle label={t('Follow me when I travel')} on={follow} onChange={(on) => { set({ follow: on }); if (on) void locate().then((r) => { if ('place' in r) choosePlace(r.place); else set({ follow: false }); }); }} />}
        />
      </Section>
      <Note icon="lock-simple">{t('Your place stays on this phone. The list of 46,000 towns is inside the app, so nothing is looked up online.')}</Note>
      <Note>{t('Is your village missing? Choose the nearest town. Within 15 km the prayer times differ by about a minute at most.')}</Note>
      {place ? null : <Btn title={t('Later')} kind="plain" onPress={goBack} style={{ marginTop: 10 }} />}
    </Page>
  );
}
