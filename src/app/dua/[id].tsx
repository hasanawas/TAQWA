import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import { DuaLook, DuaView } from '../../components/dua';
import { Btn, IconBtn, Page, Sheet } from '../../components/ui';
import { t } from '../../i18n';
import { isSetTopic, topicById } from '../../state/duas';

/** All duas for one occasion. */
export default function DuaPage() {
  const { id, at } = useLocalSearchParams<{ id: string; at?: string }>();
  const topic = topicById(Number(id));
  const [look, setLook] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  if (!topic) return <Redirect href="/duas" />;
  const set = isSetTopic(topic.id);
  return (
    <Page title={t(topic.title)} scrollRef={scroll} right={<IconBtn icon="text-aa" label={t('Text size and lines')} onPress={() => setLook(true)} style={{ marginEnd: 4 }} />}>
      {set && <Btn title={t('Say them one by one')} kind="soft" icon="list-checks" onPress={() => router.push(`/adhkar/${set}`)} style={{ marginTop: 6, marginBottom: 14 }} />}
      {topic.items.map((d, i) => (
        <View key={d.id} onLayout={d.id === at && i > 0 ? (e) => { const y = e.nativeEvent.layout.y; requestAnimationFrame(() => scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: false })); } : undefined}>
          <DuaView d={d} first={i === 0} />
        </View>
      ))}
      <Sheet open={look} onClose={() => setLook(false)} title={t('Text')}><DuaLook /></Sheet>
    </Page>
  );
}
