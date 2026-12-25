import { router, type ErrorBoundaryProps } from 'expo-router';
import { Linking, Platform, View } from 'react-native';
import { REPO_URL } from '../brand';
import { t } from '../i18n';
import { Btn, Page, Row, Section, Txt } from './ui';

/** Stands in for a page that failed, while the rest of the app goes on working. */
export function Oops({ error, retry }: ErrorBoundaryProps) {
  // Chrome, Safari and Firefox each have their own words for a file that did not come.
  const offline = Platform.OS === 'web' && (!navigator.onLine || /Failed to fetch|Load failed|NetworkError/.test(error.message));
  // In a browser the page may belong to a version that is no longer online, so it is loaded anew.
  const again = () => (Platform.OS === 'web' ? location.reload() : void retry());
  const report = `${REPO_URL}/issues/new?title=${encodeURIComponent('A page did not open')}&body=${encodeURIComponent(`${Platform.OS}: ${error.message}`)}`;
  return (
    <Page title={t('This page did not open')}>
      <Txt style={{ marginTop: 10 }}>{offline ? t('It needs the internet the first time you open it.') : t('Something went wrong here. The rest of the app goes on working, and what you saved is still there.')}</Txt>
      <View style={{ gap: 10, marginTop: 20 }}>
        <Btn title={t('Try again')} onPress={again} />
        <Btn kind="soft" title={t('Go to the first page')} onPress={() => router.replace('/')} />
      </View>
      {!offline && (
        <Section>
          <Row first icon="flag" title={t('Report a mistake')} onPress={() => void Linking.openURL(report)} />
          <Txt kind="tiny" selectable style={{ marginTop: 8 }}>{error.message.slice(0, 160)}</Txt>
        </Section>
      )}
    </Page>
  );
}
