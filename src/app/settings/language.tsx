import { Linking } from 'react-native';
import { REPO_URL } from '../../brand';
import { Note, Page, Pick, Row, Section } from '../../components/ui';
import { LANGUAGES, t } from '../../i18n';
import { chooseLanguage, phoneLanguage } from '../../state/language';
import { useApp } from '../../state/store';

export default function Language() {
  const choice = useApp((s) => s.language);
  const phone = LANGUAGES.find((l) => l.id === phoneLanguage());
  return (
    <Page title={t('Language')}>
      <Pick options={[{ id: 'auto', label: t('Like my phone'), hint: phone?.name }, ...LANGUAGES.map((l) => ({ id: l.id, label: l.name }))]} value={choice} onChange={chooseLanguage} />
      <Note>{t('The words of this app, such as the guide, still have to be read by someone of knowledge, in both languages.')}</Note>
      <Section title={t('Help with the words')}>
        <Row first icon="flag" title={t('Does a word sound wrong?')} hint={t('Tell us how you would say it. This opens GitHub')} onPress={() => void Linking.openURL(`${REPO_URL}/issues/new`)} />
      </Section>
    </Page>
  );
}
