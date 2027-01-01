import { router } from 'expo-router';
import { t } from '../i18n';
import { Btn, Empty, Page } from './ui';

/** What a page shows while nobody has chosen a place yet. */
export function NoPlace({ title, why = t('The times depend on where you are.'), root }: { title: string; why?: string; root?: boolean }) {
  return (
    <Page root={root} title={title}>
      <Empty icon="map-pin" action={<Btn title={t('Choose my place')} onPress={() => router.push('/place')} />}>{why}</Empty>
    </Page>
  );
}
