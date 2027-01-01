import { router, type Href } from 'expo-router';
import { Known } from '../../components/kids';
import { Page, Row, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { KID_SURAHS } from '../../lib/kids.ts';
import { surahName, surahs } from '../../state/quran';

export default function KidSurahs() {
  return (
    <Page title={t('Short surahs')}>
      <Txt style={{ marginBottom: 8 }}>{t('Listen, say it along, and learn it by heart.')}</Txt>
      {KID_SURAHS.map((s, i) => (
        <Row key={s} first={i === 0} title={surahName(s)} hint={count(surahs[s - 1].count, '1 ayah', '{n} ayahs')} right={<Known id={`surah/${s}`} />} onPress={() => router.push(`/kids/surah/${s}` as Href)} />
      ))}
    </Page>
  );
}
