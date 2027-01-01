import { router } from 'expo-router';
import { Btn, Empty, Page } from '../components/ui';
import { t } from '../i18n';

export default function NotFound() {
  return (
    <Page title={t('Not here yet')}>
      <Empty icon="compass" action={<Btn title={t('Go to the first page')} onPress={() => router.replace('/')} />}>{t('This page does not exist, or it is still being built.')}</Empty>
    </Page>
  );
}
