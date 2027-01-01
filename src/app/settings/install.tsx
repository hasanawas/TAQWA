import { Card, Note, Page, Section, Txt } from '../../components/ui';
import { t } from '../../i18n';

export default function Install() {
  return (
    <Page title={t('Put Taqwa on your home screen')}>
      <Txt style={{ marginTop: 6 }}>{t('It then opens like an app, also without internet.')}</Txt>
      <Section title={t('On an iPhone')}>
        <Card>
          <Txt>{t('Open this page in Safari. Touch the Share button, then “Add to Home Screen”.')}</Txt>
          <Txt kind="small">{t('Safari deletes what a website has saved when you do not use it for 7 days. On the home screen, your marks and settings stay.')}</Txt>
        </Card>
      </Section>
      <Section title={t('On an Android phone')}>
        <Card><Txt>{t('Open this page in Chrome. Touch the three dots at the top, then “Add to Home screen”.')}</Txt></Card>
      </Section>
      <Note icon="device-mobile">{t('You are looking at the web version. Reminders ring only in the phone app.')}</Note>
    </Page>
  );
}
