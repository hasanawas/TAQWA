// The bookmark: one ribbon, as in a printed mushaf. It stays until the person moves it.
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { t } from '../i18n';
import type { Ayah } from '../lib/quran.ts';
import { pageAt, refText, setMark, surahName } from '../state/quran';
import { patch, useApp } from '../state/store';
import { useTheme } from '../theme';
import { Btn, Press, Row, Toggle, Txt } from './ui';

/** A cloth ribbon with a cut end. Without `on` only its outline is drawn. */
export function Ribbon({ on, height, color, line }: { on: boolean; height: number; color: string; line: string }) {
  const h = height;
  const w = 15;
  return (
    <Svg width={w} height={h} aria-hidden>
      <Path d={`M1.5 1V${h - 2.5}L${w / 2} ${h - 8}L${w - 1.5} ${h - 2.5}V1Z`} fill={on ? color : 'none'} stroke={line} strokeWidth={1.7} strokeLinejoin="round" />
    </Svg>
  );
}

/** The ribbon in the bar of the reader. It is filled on the page where it lies. */
export function RibbonBtn({ page, onPress }: { page: number; onPress: () => void }) {
  const { c } = useTheme();
  const mark = useApp((s) => s.quran.mark);
  const here = !!mark && pageAt(mark) === page;
  return (
    <Press onPress={onPress} hitSlop={4} accessibilityLabel={here ? t('Your bookmark is on this page') : t('Bookmark')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Ribbon on={here} height={here ? 32 : 24} color={c.gold} line={here ? c.primary : c.text} />
    </Press>
  );
}

/** What the ribbon in the bar opens: put it here, go to it, or let it move along. */
export function MarkSheet({ page, first, onGo, onDone }: { page: number; first: Ayah; onGo: (x: Ayah) => void; onDone: () => void }) {
  const { c } = useTheme();
  const mark = useApp((s) => s.quran.mark);
  const moves = useApp((s) => s.quran.markMoves);
  const at = mark ? pageAt(mark) : null;
  const here = at === page;
  const put = () => { setMark(first); onDone(); };
  return (
    <View style={{ gap: 12 }}>
      {mark ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Ribbon on height={42} color={c.gold} line={c.primary} />
          <View style={{ flex: 1 }}>
            <Txt kind="strong">{here ? t('Your bookmark is on this page') : refText(mark)}</Txt>
            <Txt kind="small">{here ? refText(mark) : t('Page {p}', { p: at! })}</Txt>
          </View>
        </View>
      ) : <Txt kind="small">{t('Like the ribbon in a printed mushaf. It keeps your place, however much you leaf through other pages.')}</Txt>}
      {mark && !here && <Btn title={t('Go to my bookmark')} onPress={() => onGo(mark)} />}
      {!here && <Btn title={mark ? t('Move it to this page') : t('Put it on this page')} kind={mark ? 'soft' : 'main'} onPress={put} />}
      <View>
        <Row first title={t('Move it along as I read')} hint={t('When you finish the page with the bookmark, it goes to the next page')} right={<Toggle label={t('Move it along as I read')} on={moves} onChange={(markMoves) => patch('quran', { markMoves })} />} />
        {mark && <Row title={t('Take the bookmark away')} arrow={false} onPress={() => { setMark(null); onDone(); }} />}
      </View>
      <Txt kind="tiny">{here || !mark ? t('To mark one ayah in {name}, tap the ayah.', { name: surahName(first.s) }) : t('It opens from the Quran tab too.')}</Txt>
    </View>
  );
}
