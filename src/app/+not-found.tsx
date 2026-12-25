import { router } from 'expo-router';
import { Btn, Page, Txt } from '../components/ui';
import { t } from '../i18n';

export default function NotFound() {
  return (
    <Page title={t('Not here yet')}>
      <Txt style={{ marginTop: 10, marginBottom: 20 }}>{t('This page does not exist, or it is still being built.')}</Txt>
      <Btn title={t('Go to the first page')} onPress={() => router.replace('/')} />
    </Page>
  );
}
