import { router } from 'expo-router';
import { t } from '../i18n';
import { Btn, Page, Txt } from './ui';

/** What a page shows while nobody has chosen a place yet. */
export function NoPlace({ title, why = t('The times depend on where you are.'), root }: { title: string; why?: string; root?: boolean }) {
  return (
    <Page root={root} title={title}>
      <Txt style={{ marginTop: 6, marginBottom: 16 }}>{why}</Txt>
      <Btn title={t('Choose my place')} onPress={() => router.push('/place')} />
    </Page>
  );
}
