import { useLocalSearchParams } from 'expo-router';
import { Differ, open, PartView, SeeAlso, Source } from '../../components/guide';
import { Rakahs } from '../../components/Rakahs';
import { Btn, Note, Page, Txt } from '../../components/ui';
import { Voluntary } from '../../components/Voluntary';
import { t } from '../../i18n';
import { POSES } from '../../lib/figures.ts';
import { guideById, GUIDES } from '../../lib/guide.ts';
import { stepOf } from '../../state/guide';
import { useApp } from '../../state/store';

// The web version gets a page of its own for each part of the guide.
export const generateStaticParams = () => GUIDES.map((g) => ({ page: g.id }));

export default function GuidePage() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const g = guideById(page) ?? GUIDES[0];
  const at = useApp((s) => stepOf(s, g.id));
  // Steps are counted through the whole page, and the pictures can only change where people are shown.
  const before = g.parts.map((_, i) => g.parts.slice(0, i).reduce((n, p) => n + (p.steps?.length ?? 0), 0));
  const first = g.parts.findIndex((p) => p.steps?.some((s) => s.picture in POSES && s.picture !== 'asking'));
  return (
    <Page title={t(g.title)}>
      <Txt size={17} style={{ marginTop: 2, marginBottom: 4 }}>{t(g.intro)}</Txt>
      <Source>{g.src}</Source>
      {g.walk && <Btn icon="steps" title={g.id === 'prayer' ? t('Practise a prayer') : at ? t('Go on with step {n}', { n: at + 1 }) : t('One step at a time')} onPress={() => open(`/guide/walk?what=${g.id}`)} style={{ marginTop: 18 }} />}
      {g.id === 'rakahs' && <Rakahs />}
      {g.id === 'voluntary' && <Voluntary />}
      {g.parts.map((p, i) => <PartView key={p.title} part={p} from={before[i]} people={i === first} />)}
      {g.differ && <Differ lines={g.differ} />}
      {g.see && <SeeAlso see={g.see} />}
      <Note>{t('Written from the hadith and ayahs named on this page. If you learned something differently, ask someone of knowledge near you.')}</Note>
    </Page>
  );
}
