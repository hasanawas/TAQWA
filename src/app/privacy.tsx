import { Linking, View } from 'react-native';
import { APP_NAME, REPO_URL } from '../brand';
import { Card, Page, Row, Section, Txt } from '../components/ui';
import { t } from '../i18n';

/** What the app may ask a phone for, and what happens when the answer is no. */
const ASKS: [what: string, why: string][] = [
  ['Your place', 'For prayer times and the Qibla. They are worked out on your phone, and the app does not send your place to anyone. If you say no, search for your town. That works without internet too.'],
  ['Notifications', 'For the reminders you choose. Your phone makes them itself. If you say no, everything else still works.'],
  ['Alarms (Android)', 'So that a reminder comes at the exact minute. Without this it can come later.'],
];

const LEAVING: [what: string, why: string][] = [
  ['Mosques nearby', 'Your maps app does the search. It has its own rules.'],
  ['Listening to the Quran', 'The recitation comes from GitHub, page by page, the first time you listen. GitHub sees your internet address (IP), but not who you are.'],
  ['Report a mistake', 'This opens GitHub. What you write there is public.'],
  ['Share', 'You choose the app and the person.'],
  ['A backup', 'It is a file that you save or send yourself. Whoever has the file can read it.'],
  ["Your phone's own backup", 'If your phone saves its apps to Google or iCloud, this app is part of it. You can turn that off in the settings of your phone.'],
  ['The version in a browser', 'It comes from GitHub, which sees your internet address (IP), as any website does. What you mark stays in your browser.'],
];

/** The privacy policy, in words anyone can read. The app stores ask for its address. */
export default function Privacy() {
  const list = (lines: [string, string][]) => (
    <Card style={{ gap: 16 }}>
      {lines.map(([what, why]) => (
        <View key={what} style={{ gap: 2 }}>
          <Txt kind="strong">{t(what)}</Txt>
          <Txt kind="small">{t(why)}</Txt>
        </View>
      ))}
    </Card>
  );
  return (
    <Page title={t('Privacy')}>
      <Card style={{ marginTop: 6 }}>
        <Txt>{t('Your worship is between you and Allah. Your prayers, fasts, duas, places and settings stay on your phone. The makers of {app} cannot see any of it.', { app: APP_NAME })}</Txt>
        <Txt>{t('There is no account, no ads, no tracking and no server that collects anything. This is the same for children and adults.')}</Txt>
      </Card>
      <Section title={t('What the app may ask for')}>{list(ASKS)}</Section>
      <Section title={t('When something leaves the app')}>{list(LEAVING)}</Section>
      <Section title={t('Deleting it')}>
        <Card><Txt>{t('“Delete everything” in “Your data” removes all of it at once. Removing the app removes it from your phone too.')}</Txt></Card>
      </Section>
      <Section box>
        <Row first icon="question" title={t('Ask about privacy')} hint={t('On GitHub, where everyone can read the answer')} onPress={() => void Linking.openURL(`${REPO_URL}/issues/new`)} />
      </Section>
      <Txt kind="tiny" center style={{ marginTop: 28 }}>{t('Last changed on 25 December 2026')}</Txt>
    </Page>
  );
}
