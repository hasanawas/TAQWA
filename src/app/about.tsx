import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';
import { APP_NAME, APP_NAME_AR, REPO_URL, TAGLINE } from '../brand';
import { Wall } from '../components/Lattice';
import { Logo } from '../components/Logo';
import { Card, Page, Row, Section, Txt } from '../components/ui';
import { t } from '../i18n';
import { shareText } from '../native/share';
import { LANGUAGES } from '../state/quran';
import { useTheme } from '../theme';

const SOURCES: [string, string][] = [
  ['Quran', 'Uthmani text from the Quranic Universal Library, compared letter by letter with the text of the King Fahd Complex.'],
  ['Printed mushaf', 'The pages of the Madinah mushaf, drawn by the King Fahd Complex for the Printing of the Holy Quran, 1441 AH. Outlines from quran-svg-elements 5.0.0 by Quran.ws. Tajweed colors after the key of Dar al-Maarifah: tajweed-schemes by Quran.ws and the Tajweed Rule Corpus of Quranpedia. The data of Quran.ws and Quranpedia is under CC BY 4.0. The outlines were sorted by color, and the colors were changed for easier reading. The names of the surahs all over the app are cut out of these pages.'],
  ['Translations of the meaning', `${LANGUAGES.map((l) => `${l.name}: ${l.by}`).join('. ')}. From Tanzil, QuranEnc and the Quran API.`],
  ['Recitation', 'Ali Al-Huthaify, Maher Al-Muaiqly, Muhammad Ayyoub, Khalid Al-Muhanna and Ibrahim Al-Akhdar, published by the King Fahd Complex in Madinah. When each letter is said was worked out by a program of our own.'],
  ['Hadith', 'Sahih al-Bukhari and Sahih Muslim, with a few from Tirmidhi, Abu Dawud and Ibn Majah. The English is our own, in simple words.'],
  ['Duas and adhkar', 'Hisn al-Muslim, and more duas from the Quran and the hadith. Each has its source.'],
  ['Prayer times and Qibla', 'Adhan by Batoul Apps, worked out on your phone from the position of the sun.'],
  ['Hijri calendar', 'The Umm al-Qura calendar of Makkah, with the change you set for your country.'],
  ['Towns', 'GeoNames (CC BY 4.0).'],
  ['Airports', 'OurAirports, free for everyone to use.'],
  ['Icons and fonts', 'Phosphor Icons. Outfit, Figtree, Amiri and Scheherazade New.'],
];

export default function About() {
  const { c } = useTheme();
  return (
    <Page title={t('About')}>
      <Wall height={230} style={styles.wall}>
        <Logo height={66} body="#FAF8F0" dots="#D6B56D" />
        <Txt kind="heading" color={c.onWall} style={{ marginTop: 10 }}>{APP_NAME}</Txt>
        <Txt kind="small" center color={c.onWallSoft}>{t(TAGLINE)}</Txt>
      </Wall>
      <Section title={t('Why it exists')}>
        <Card>
          <Txt>{t('{name} means being mindful of Allah in everything you do. This app is a service, made in the hope that it makes life easier for at least one Muslim.', { name: `${APP_NAME} (${APP_NAME_AR})` })}</Txt>
          <Txt>{t('It is free, now and later. It has no ads, no account and no tracking. It works without internet, and what you do in it stays on your phone.')}</Txt>
        </Card>
      </Section>
      <Section box>
        <Row first icon="share-network" title={t('Tell someone about it')} onPress={() => void shareText(`${APP_NAME} (${APP_NAME_AR}). ${t('Prayer times, Quran, duas and reminders. Free, with no ads and no account.')} https://hasanawas.github.io/TAQWA/`)} />
        <Row icon="flag" title={t('Report a mistake')} hint={t('Especially in an ayah, a hadith or a dua')} onPress={() => void Linking.openURL(`${REPO_URL}/issues/new`)} />
        <Row icon="shield-check" title={t('Privacy')} hint={t('What stays on your phone')} onPress={() => router.push('/privacy')} />
      </Section>
      <Section title={t('Where everything comes from')}>
        <Card style={{ gap: 16 }}>
          {SOURCES.map(([what, from]) => (
            <View key={what} style={{ gap: 2 }}>
              <Txt kind="strong">{t(what)}</Txt>
              <Txt kind="small">{t(from)}</Txt>
            </View>
          ))}
        </Card>
      </Section>
      <Section title={t('Please know')}>
        <Card><Txt kind="small">{t('The hadith, duas and notes are still waiting for a review by a qualified scholar. The app helps with daily practice and does not give rulings. For questions about your own situation, ask someone of knowledge you trust.')}</Txt></Card>
      </Section>
      <Txt kind="tiny" center style={{ marginTop: 28 }}>{t('Version {v}', { v: Constants.expoConfig?.version ?? '' })}</Txt>
    </Page>
  );
}

const styles = StyleSheet.create({ wall: { alignItems: 'center', gap: 4, paddingVertical: 28, marginTop: 6 } });
