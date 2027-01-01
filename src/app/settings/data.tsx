import { router } from 'expo-router';
import { useState } from 'react';
import { APP_NAME } from '../../brand';
import { Btn, Note, Page, Row, Section, Sheet, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { dayKey } from '../../lib/time.ts';
import { openBackup, saveBackup } from '../../native/backup';
import { dropRecordings, keptRecordings } from '../../native/recordings';
import { stopReciting } from '../../state/recite';
import { eraseEverything, flush, revive, serialize, set, type State } from '../../state/store';

export default function Data() {
  const [said, setSaid] = useState('');
  const [found, setFound] = useState<State | null>(null);
  const [erase, setErase] = useState(false);
  const [kept, setKept] = useState(keptRecordings);
  const save = async () => {
    const d = new Date();
    try {
      await saveBackup(serialize(), `taqwa-${dayKey({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() })}.json`);
    } catch {
      setSaid(t('The backup could not be saved. Check that there is space on your phone and try again.'));
    }
  };
  const open = async () => {
    setSaid('');
    try {
      const text = await openBackup();
      if (text) setFound(revive(JSON.parse(text)));
    } catch {
      setSaid(t('That file is not a {app} backup. Nothing was changed.', { app: APP_NAME }));
    }
  };
  return (
    <Page title={t('Your data')}>
      <Txt style={{ marginTop: 6 }}>{t('Everything you mark, save and set stays on this phone. There is no account and nobody else can see it.')}</Txt>
      <Section box style={{ marginTop: 16 }}>
        <Row first icon="download-simple" title={t('Save a backup')} hint={t('One small file. Keep it in your cloud drive or send it to your new phone')} onPress={() => void save()} />
        <Row icon="arrow-counter-clockwise" title={t('Bring a backup back')} hint={t('Replaces what is on this phone')} onPress={() => void open()} />
        <Row icon="trash" danger title={t('Delete everything')} hint={t('Your marks, saved items and settings')} onPress={() => setErase(true)} />
        <Row icon="shield-check" title={t('Privacy')} hint={t('What the app asks for and why')} onPress={() => router.push('/privacy')} />
      </Section>
      {kept?.pages ? (
        <Section box title={t('Recitation')} hint={t('Pages you listened to stay on this phone, so that they play without internet.')}>
          <Row first icon="trash" title={t('Delete the recordings')} hint={`${count(kept.pages, '1 page', '{n} pages')} · ${Math.max(1, Math.round(kept.bytes / 1e6))} MB`} onPress={() => { stopReciting(); dropRecordings(); setKept(keptRecordings()); }} />
        </Section>
      ) : null}
      {said ? <Note icon="warning-circle">{said}</Note> : null}
      <Sheet open={!!found} onClose={() => setFound(null)} title={t('Use this backup?')}>
        <Txt>{`${t('It has {days} and {marks}.', { days: count(Object.keys(found?.log ?? {}).length, 'one day of prayers', '{n} days of prayers'), marks: count(found?.quran.bookmarks.length ?? 0, 'one Quran bookmark', '{n} Quran bookmarks') })} ${t('What is on this phone now will be replaced.')}`}</Txt>
        <Btn title={t('Use the backup')} style={{ marginTop: 18 }} onPress={() => { if (found) set(found); void flush(); setFound(null); router.replace('/'); }} />
        <Btn title={t('Keep what I have')} kind="plain" onPress={() => setFound(null)} />
      </Sheet>
      <Sheet open={erase} onClose={() => setErase(false)} title={t('Delete everything?')}>
        <Txt>{t('This cannot be undone. If you may want your marks again, save a backup first.')}</Txt>
        <Btn title={t('Delete everything')} kind="danger" style={{ marginTop: 14 }} onPress={() => { setErase(false); void eraseEverything().then(() => router.replace('/')); }} />
        <Btn title={t('Keep it')} onPress={() => setErase(false)} />
      </Sheet>
    </Page>
  );
}
