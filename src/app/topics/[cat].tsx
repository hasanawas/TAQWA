import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { DuaForm, DuaLook, DuaView } from '../../components/dua';
import { Btn, IconBtn, Page, Row, Sheet, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { asDua, CATEGORIES, duaById, homeOf } from '../../state/duas';
import { useApp, type MyDua } from '../../state/store';

/** The topics of one kind, the saved duas, or the ones the user wrote. */
export default function TopicsPage() {
  const { cat } = useLocalSearchParams<{ cat: string }>();
  if (cat === 'saved') return <Saved />;
  if (cat === 'mine') return <Mine />;
  const group = CATEGORIES.find((x) => x.id === cat);
  if (!group) return <Redirect href="/duas" />;
  return (
    <Page title={t(group.title)}>
      {group.topics.map((x, i) => (
        <Row key={x.id} first={i === 0} title={t(x.title)} value={x.items.length > 1 ? String(x.items.length) : undefined} onPress={() => router.push(`/dua/${x.id}`)} />
      ))}
    </Page>
  );
}

function Saved() {
  const { favourites, mine } = useApp((s) => s.duas);
  const [look, setLook] = useState(false);
  const list = favourites.map((id) => duaById(id, mine)).filter((d) => !!d);
  return (
    <Page title={t('Saved duas')} right={<IconBtn icon="text-aa" label={t('Text size and lines')} onPress={() => setLook(true)} style={{ marginRight: 4 }} />}>
      {list.map((d, i) => (
        <DuaView key={d.id} d={d} first={i === 0} name={homeOf(d)} />
      ))}
      {!list.length && <Txt kind="small" style={{ paddingVertical: 12 }}>{t('Tap the bookmark under a dua to keep it here.')}</Txt>}
      <Sheet open={look} onClose={() => setLook(false)} title={t('Text')}><DuaLook /></Sheet>
    </Page>
  );
}

function Mine() {
  const mine = useApp((s) => s.duas.mine);
  const [editing, setEditing] = useState<MyDua | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <Page title={t('Written by you')} right={<IconBtn icon="plus" label={t('Add your own dua')} onPress={() => { setEditing(null); setOpen(true); }} style={{ marginRight: 4 }} />}>
      {mine.map((m, i) => (
        <DuaView key={m.id} d={asDua(m)} first={i === 0} name={m.title}>
          <IconBtn icon="pencil-simple" label={t('Change {name}', { name: m.title })} onPress={() => { setEditing(m); setOpen(true); }} />
        </DuaView>
      ))}
      {!mine.length && (
        <>
          <Txt style={{ paddingVertical: 12 }}>{t('Write what you ask Allah for, in any language. You can also add it to the morning, the evening, after prayer or before sleep.')}</Txt>
          <Btn title={t('Add your own dua')} kind="soft" icon="plus" onPress={() => { setEditing(null); setOpen(true); }} />
        </>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={editing ? t('Change your dua') : t('Add your own dua')}>
        <DuaForm key={editing?.id ?? 'new'} m={editing ?? undefined} onDone={() => setOpen(false)} />
      </Sheet>
    </Page>
  );
}
