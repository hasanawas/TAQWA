import { Wall } from '../../components/Lattice';
import { Btn, Note, Page, Row, Section, Stepper, Toggle, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { HIJRI_MONTHS } from '../../lib/hijri.ts';
import { MONTHS } from '../../lib/time.ts';
import { useNow } from '../../state/clock';
import { countryName } from '../../state/places';
import { hijriAdjust, patch, useApp } from '../../state/store';
import { placeName } from '../../lib/cities.ts';
import { useTheme } from '../../theme';

export default function HijriSettings() {
  const { c } = useTheme();
  const now = useNow();
  const hijri = useApp((s) => s.hijri);
  const adjust = useApp(hijriAdjust);
  const auto = hijri.adjust === 'auto';
  return (
    <Page title={t('Hijri date')}>
      {now && (
        <Wall height={110} style={{ marginTop: 6, gap: 2 }}>
          <Txt kind="title" color={c.onWall}>{`${now.hijri.d}\u00a0${t(HIJRI_MONTHS[now.hijri.m - 1])} ${now.hijri.y}`}</Txt>
          <Txt kind="small" color={c.onWallSoft}>{`${now.day.d}\u00a0${t(MONTHS[now.day.m - 1])} ${now.day.y}`}</Txt>
        </Wall>
      )}
      <Section box style={{ marginTop: 16 }}>
        <Row
          first
          title={t('Move the date')}
          hint={auto ? (adjust && now ? t('Automatic for {country}: the moon is often seen a day later there', { country: countryName(now.place) || placeName(now.place) }) : t('Automatic')) : t('Set by you')}
          right={<Stepper label={t('Move the date')} value={adjust} min={-2} max={2} show={(n) => (n === 0 ? t('0 days') : n === 1 ? t('+1 day') : n === -1 ? t('-1 day') : t('{n} days', { n: n > 0 ? `+${n}` : n }))} onChange={(n) => patch('hijri', { adjust: n })} />}
        />
        <Row title={t('The day begins at Maghrib')} hint={t('Shows the next Hijri date from sunset')} right={<Toggle label={t('The day begins at Maghrib')} on={hijri.atMaghrib} onChange={(atMaghrib) => patch('hijri', { atMaghrib })} />} />
      </Section>
      <Note>{t('Months begin when the new moon is seen, so your country can be a day before or after the calculated calendar. For Ramadan and the two Eids, follow the announcement where you live, then set the date here.')}</Note>
      {!auto && <Btn title={t('Go back to automatic')} kind="soft" onPress={() => patch('hijri', { adjust: 'auto' })} style={{ marginTop: 20 }} />}
    </Page>
  );
}
