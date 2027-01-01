import { useState } from 'react';
import { View } from 'react-native';
import { DuaText } from '../../components/dua';
import { Source } from '../../components/guide';
import { KnowBtn, Known } from '../../components/kids';
import { Box, Page, Row, Sheet, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { KID_DUAS } from '../../lib/kids.ts';
import { duaById, nameOfDua, topicById } from '../../state/duas';

/** The first duas a child learns. They are the ones of the library, with the same words. */
export default function KidDuas() {
  const [open, setOpen] = useState<number | null>(null);
  const shown = KID_DUAS.find((x) => x.topic === open);
  return (
    <Page title={t('My first duas')}>
      <Txt style={{ marginTop: 6, marginBottom: 14 }}>{t('Short words for every day.')}</Txt>
      <Box>{KID_DUAS.map(({ topic, ids }, i) => <Row key={topic} first={i === 0} title={t(topicById(topic)!.title)} hint={nameOfDua(duaById(ids[0], [])!)} right={<Known id={`dua/${topic}`} />} onPress={() => setOpen(topic)} />)}</Box>
      <Sheet open={!!shown} onClose={() => setOpen(null)} title={shown ? t(topicById(shown.topic)!.title) : ''}>
        {shown && (
          <View style={{ gap: 24 }}>
            {shown.ids.map((id) => {
              const d = duaById(id, [])!;
              return <View key={id} style={{ gap: 8 }}><DuaText d={d} center /><Source center>{d.ref}</Source></View>;
            })}
            <KnowBtn id={`dua/${shown.topic}`} />
          </View>
        )}
      </Sheet>
    </Page>
  );
}
