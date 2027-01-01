// The small pieces every screen is made of.
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import {
  Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type ScrollViewInstance, type ScrollViewProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rtl, t } from '../i18n';
import { fitWords, longestWord } from '../lib/fit.ts';
import { tap } from '../native/haptics';
import { side } from '../native/side';
import { useStatusLine } from '../native/status';
import { fieldFont, scriptFont, scriptOf } from '../native/scripts';
import { useSize } from '../native/size';
import { F, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Panel, showSheet, useBack } from './sheet';
import { StatusInk } from './StatusInk';

type Kind = 'title' | 'heading' | 'strong' | 'text' | 'small' | 'tiny' | 'number';
const KINDS: Record<Kind, { size: number; line: number; font: string }> = {
  title: { size: 28, line: 34, font: F.title },
  heading: { size: 19, line: 25, font: F.title },
  strong: { size: 16, line: 23, font: F.strong },
  text: { size: 16, line: 24, font: F.text },
  small: { size: 14, line: 20, font: F.text },
  tiny: { size: 12.5, line: 17, font: F.medium },
  number: { size: 18, line: 24, font: F.number },
};

type TxtProps = TextProps & { kind?: Kind; color?: string; size?: number; /** The most this text may grow, where the room is fixed. */ most?: number; /** A width its longest word must fit in, so that no word is broken. */ fit?: number; center?: boolean; style?: StyleProp<TextStyle> };
// The theme works out every size, also from the phone's own setting. So the phone must not scale again.
/** Lists are put together with a comma, and Arabic has one of its own. */
const written = (children: TextProps['children']) =>
  rtl() && typeof children === 'string' ? children.replace(/([\u0600-\u06ff]), /g, '$1، ').replace(/, (?=[\u0600-\u06ff])/g, '، ') : children;

export function Txt({ kind = 'text', color, size, most, fit, center, style, children, ...rest }: TxtProps) {
  const { c, fs } = useTheme();
  const k = KINDS[kind];
  const base = size ?? k.size;
  const full = fs(base, most);
  const px = fit && typeof children === 'string' ? fitWords(children, full, fit) : full;
  const line = Math.round(px * (k.line / k.size) * 10) / 10;
  const script = scriptOf(children);
  return (
    <Text
      {...rest}
      allowFontScaling={false}
      style={[
        // A name in Latin letters or a number also stands on the right there.
        rtl() && { textAlign: side('right') },
        // A sentence that begins with a Latin name is still an Arabic one.
        script && rtl() && { writingDirection: 'rtl' },
        { fontFamily: k.font, fontSize: px, lineHeight: line, color: color ?? (kind === 'small' || kind === 'tiny' ? c.soft : c.text) },
        kind === 'number' && { fontVariant: ['tabular-nums'] },
        center && { textAlign: 'center' },
        style,
        script && inScript(script, { fontFamily: k.font, fontSize: px, lineHeight: line }, style),
      ]}
    >
      {written(children)}
    </Text>
  );
}
const STRONG: string[] = [F.title, F.strong];
/** Arabic words of the interface have fonts of their own, and need a little more room above and below. */
function inScript(script: string, usual: { fontFamily: string; fontSize: number; lineHeight: number }, style: StyleProp<TextStyle>): TextStyle {
  const { fontFamily, fontSize, lineHeight } = { ...usual, ...StyleSheet.flatten(style) };
  return { fontFamily: scriptFont(script, STRONG.includes(fontFamily)) ?? fontFamily, lineHeight: Math.max(lineHeight, Math.round(fontSize * 1.5)) };
}

// Tells the browser's or iPhone's screen reader to use its Arabic voice.
const ARABIC = (Platform.OS === 'web' ? { lang: 'ar' } : { accessibilityLanguage: 'ar' }) as object;

type ArabicProps = TextProps & { size?: number; color?: string; font?: 'arabic' | 'arabicBold' | 'quran' | 'quranAlt'; center?: boolean; line?: number };
/** Arabic text, always right to left. */
export function Arabic({ size = 26, color, font = 'arabic', center, line, style, ...rest }: ArabicProps) {
  const { c, phone } = useTheme();
  const height = line ?? (font === 'quran' || font === 'quranAlt' ? 2.15 : 1.9);
  const px = Math.round(size * phone);
  return (
    <Text
      {...rest}
      {...ARABIC}
      allowFontScaling={false}
      style={[{ fontFamily: F[font], fontSize: px, lineHeight: Math.round(px * height), color: color ?? c.text, writingDirection: 'rtl', textAlign: center ? 'center' : side('right') }, style]}
    />
  );
}

/** A pressable that dims while touched. */
export function Press({ style, onPress, quiet, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; quiet?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPress={onPress && ((e) => { if (!quiet) tap(); onPress(e); })}
      style={({ pressed }) => [style, pressed && styles.pressed, rest.disabled && styles.disabled]}
    />
  );
}

export function IconBtn({ icon, label, onPress, color, filled, size = 24, style }: { icon: IconName; label: string; onPress: () => void; color?: string; filled?: boolean; size?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <Press accessibilityLabel={label} onPress={onPress} hitSlop={4} style={[styles.iconBtn, style]}>
      <Icon name={icon} size={size} color={color ?? c.text} filled={filled} />
    </Press>
  );
}

/** 'gold' and 'wall' are for buttons on the emerald wall. */
type BtnKind = 'main' | 'soft' | 'plain' | 'danger' | 'gold' | 'wall';
export function Btn({ title, label, onPress, kind = 'main', icon, disabled, style }: { title: string; /** For screen readers, when the title alone could mean several things. */ label?: string; onPress: () => void; kind?: BtnKind; icon?: IconName; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const [bg, fg] = {
    main: [c.primary, c.onPrimary], soft: [c.tint, c.onTint], plain: ['transparent', c.primary], danger: ['transparent', c.danger], gold: [c.gold, c.onGold], wall: ['transparent', c.onWall],
  }[kind];
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={label} accessibilityState={{ disabled }} style={[styles.btn, { backgroundColor: bg }, style]}>
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Txt kind="strong" color={fg} center style={{ flexShrink: 1 }}>{title}</Txt>
    </Press>
  );
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  const { c } = useTheme();
  const still = useReducedMotion();
  const x = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    x.value = still ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 160 });
  }, [on, still, x]);
  const way = rtl() ? -1 : 1;
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * way * 20 }] }));
  return (
    <Press
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled }}
      aria-checked={on}
      disabled={disabled}
      onPress={() => onChange(!on)}
      hitSlop={8}
      style={[styles.track, { backgroundColor: on ? c.primary : c.dark ? c.tone('#33524733') : c.tone('#C9CFC3'), borderColor: on ? c.primary : c.dark ? c.tone('#4B695C') : c.tone('#B4BCB0') }]}
    >
      <Animated.View style={[styles.knob, { backgroundColor: on ? c.onPrimary : c.dark ? c.tone('#A9BDB0') : '#FFFFFF' }, knob]} />
    </Press>
  );
}

/** Minus, value, plus. */
export function Stepper({ value, onChange, min = -Infinity, max = Infinity, step = 1, show, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; show?: (n: number) => string; label: string }) {
  const { c } = useTheme();
  const text = show ? show(value) : String(value);
  const go = (by: number) => onChange(Math.min(max, Math.max(min, +(value + by).toFixed(2))));
  return (
    <View style={styles.stepper} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => go(e.nativeEvent.actionName === 'increment' ? step : -step)}>
      <Press accessibilityLabel={t('Less: {what}', { what: label })} disabled={value <= min} onPress={() => go(-step)} style={[styles.stepBtn, { backgroundColor: c.tint }]}>
        <Icon name="minus" size={18} color={c.onTint} />
      </Press>
      <Txt kind="number" size={16} center style={{ minWidth: 62, paddingHorizontal: 6 }}>{text}</Txt>
      <Press accessibilityLabel={t('More: {what}', { what: label })} disabled={value >= max} onPress={() => go(step)} style={[styles.stepBtn, { backgroundColor: c.tint }]}>
        <Icon name="plus" size={18} color={c.onTint} />
      </Press>
    </View>
  );
}

export type Option<T> = { id: T; label: string; hint?: string };
/** A row of choices where one is picked. */
export function Choice<T extends string | number>({ options, value, onChange, label, style }: { options: Option<T>[]; value: T; onChange: (id: T) => void; label: string; style?: StyleProp<ViewStyle> }) {
  const { c, fs } = useTheme();
  // One under the other when a word would not fit beside the others.
  const each = (useSize().width - 48) / options.length - 14;
  const tall = options.some((o) => longestWord(o.label) * fs(14) > each);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.choice, { backgroundColor: c.sunken }, tall && { flexDirection: 'column' }, style]}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Press key={String(o.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(o.id)} hitSlop={{ top: 4, bottom: 4 }} style={[tall ? styles.choiceLine : styles.choiceItem, on && { backgroundColor: c.primary }]}>
            <Txt kind="small" center color={on ? c.onPrimary : c.text} style={{ fontFamily: F.strong }}>{o.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

/** A list of choices, one per line, with room to explain each. */
export function Pick<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (id: T) => void }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup">
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <Press key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(o.id)} style={[styles.pick, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt kind={on ? 'strong' : 'text'}>{o.label}</Txt>
              {o.hint ? <Txt kind="small">{o.hint}</Txt> : null}
            </View>
            <View style={[styles.dot, { borderColor: on ? c.primary : c.faint, backgroundColor: on ? c.primary : 'transparent' }]}>{on && <Icon name="check" size={14} color={c.onPrimary} />}</View>
          </Press>
        );
      })}
    </View>
  );
}

export function Chip({ label, on, onPress, icon }: { label: string; on?: boolean; onPress: () => void; icon?: IconName }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} accessibilityState={{ selected: !!on }} aria-pressed={!!on} hitSlop={{ top: 4, bottom: 4 }} style={[styles.chip, { borderColor: on ? c.primary : c.line, backgroundColor: on ? c.primary : 'transparent' }]}>
      {icon && <Icon name={icon} size={17} color={on ? c.onPrimary : c.primary} />}
      <Txt kind="small" color={on ? c.onPrimary : c.text} style={{ fontFamily: F.medium }}>{label}</Txt>
    </Press>
  );
}

type RowProps = {
  title: string;
  hint?: string;
  icon?: IconName;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  first?: boolean;
  danger?: boolean;
  /** False for something that happens right here and opens nothing. */
  arrow?: boolean;
};
/** One line in a list: a title, maybe an explanation, and something on the right. */
export function Row({ title, hint, icon, value, onPress, right, first, danger, arrow = true }: RowProps) {
  const { c, fs } = useTheme();
  const words = (
    <>
      <Txt style={{ fontFamily: F.medium }} color={danger ? c.danger : c.text}>{title}</Txt>
      {hint ? <Txt kind="small" style={{ marginTop: 1 }}>{hint}</Txt> : null}
    </>
  );
  const body = (
    <>
      {icon && (
        <View style={[styles.rowIcon, { backgroundColor: danger ? 'transparent' : c.tint }]}>
          <Icon name={icon} size={20} color={danger ? c.danger : c.onTint} />
        </View>
      )}
      {value ? (
        <View style={styles.rowValue}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: fs(110) }}>{words}</View>
          <Txt kind="small" style={{ maxWidth: '45%', textAlign: side(rtl() ? 'left' : 'right') }}>{value}</Txt>
        </View>
      ) : <View style={{ flex: 1 }}>{words}</View>}
      {onPress && !right && arrow ? <Icon name="caret-right" size={16} color={c.faint} /> : null}
    </>
  );
  const style = [styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }];
  if (!right) return onPress ? <Press onPress={onPress} style={style}>{body}</Press> : <View style={style}>{body}</View>;
  // A button may not sit inside another button, so what is on the right gets its own place.
  // It moves to a line of its own when it would leave too little room for large text.
  const left = [styles.rowWords, { flexBasis: fs(110) + (icon ? 48 : 0) }];
  return (
    <View style={[style, { flexWrap: 'wrap' }]}>
      {onPress ? <Press onPress={onPress} style={left}>{body}</Press> : <View style={left}>{body}</View>}
      <View style={{ marginStart: 'auto' }}>{right}</View>
    </View>
  );
}

/** A titled group of content. */
export function Section({ title, action, children, style }: { title?: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: 28 }, style]}>
      {title ? (
        <View style={styles.sectionHead}>
          <Txt kind="heading" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** A quiet surface that groups related rows. */
export function Box({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[styles.box, { backgroundColor: c.raised, borderColor: c.line }, style]}>{children}</View>;
}

export function Note({ children, icon = 'info' }: { children: ReactNode; icon?: IconName }) {
  const { c } = useTheme();
  return (
    <View style={[styles.note, { backgroundColor: c.sunken }]}>
      <Icon name={icon} size={18} color={c.soft} />
      <Txt kind="small" style={{ flex: 1 }}>{children}</Txt>
    </View>
  );
}

export function Field({ label, hint, style, ...rest }: TextInputProps & { label: string; hint?: string }) {
  const { c, fs } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt kind="small" color={c.text} style={{ fontFamily: F.medium }}>{label}</Txt>
      <TextInput
        allowFontScaling={false}
        accessibilityLabel={label}
        placeholderTextColor={c.soft}
        {...rest}
        style={[
          styles.field, { borderColor: c.line, backgroundColor: c.raised, color: c.text, fontFamily: fieldFont(rest) ?? F.text, fontSize: fs(16), textAlign: rtl() ? 'right' : undefined, writingDirection: rtl() ? 'rtl' : 'auto' },
          // Phones let the field grow with its words, a browser has to be asked.
          Platform.OS === 'web' && rest.multiline && ({ fieldSizing: 'content' } as object), style,
        ]}
      />
      {hint ? <Txt kind="tiny">{hint}</Txt> : null}
    </View>
  );
}

export function Search({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (s: string) => void; placeholder: string; autoFocus?: boolean }) {
  const { c, fs } = useTheme();
  return (
    <View style={[styles.search, { borderColor: c.line, backgroundColor: c.raised }]}>
      <View style={{ flexShrink: 0 }}><Icon name="magnifying-glass" size={20} color={c.soft} /></View>
      <TextInput
        allowFontScaling={false}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={c.soft}
        value={value}
        onChangeText={onChange}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        style={[{ flex: 1, minWidth: 0, height: 48, color: c.text, fontFamily: fieldFont({ value, placeholder }) ?? F.text, fontSize: fs(16, 1.35), textAlign: rtl() ? 'right' : undefined, writingDirection: rtl() ? 'rtl' : 'auto' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
      />
      {value ? <IconBtn icon="x" size={18} label={t('Clear search')} onPress={() => onChange('')} style={{ marginEnd: -10 }} /> : null}
    </View>
  );
}

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Top bar of a screen that was opened from another one. */
export function Bar({ title, right, back = true, color }: { title?: string; right?: ReactNode; back?: boolean; color?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
      {back ? <IconBtn icon="arrow-left" label={t('Back')} onPress={goBack} color={color} /> : <View style={{ width: 12 }} />}
      <Txt kind="heading" numberOfLines={2} accessibilityRole="header" color={color} style={{ flex: 1, marginEnd: right ? 0 : 12 }}>{title}</Txt>
      {right}
    </View>
  );
}

/** A scrolling page with a top bar. Pass `root` for pages that sit in the bottom bar. */
export function Page({ title, right, root, children, footer, scroll, scrollRef, list }: { title: string; right?: ReactNode; root?: boolean; children?: ReactNode; footer?: ReactNode; scroll?: ScrollViewProps; scrollRef?: Ref<ScrollViewInstance>; /** A long list that scrolls by itself, in place of `children`. */ list?: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      {root ? (
        <View style={[styles.rootBar, { paddingTop: insets.top + 14 }]}>
          <Txt kind="title" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
          {right}
        </View>
      ) : (
        <Bar title={title} right={right} />
      )}
      {list ?? (
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} {...scroll} contentContainerStyle={[{ paddingHorizontal: 20, paddingBottom: (root ? 24 : insets.bottom + 32) }, scroll?.contentContainerStyle]}>
          {children}
        </ScrollView>
      )}
      {footer ? <View style={[styles.footer, { borderTopColor: c.line, backgroundColor: c.bg, paddingBottom: insets.bottom + 12 }]}>{footer}</View> : null}
    </View>
  );
}

/** A panel that slides up from the bottom. It is drawn by <SheetHost>, above every screen. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const id = useId();
  const path = usePathname() + JSON.stringify(useGlobalSearchParams());
  const last = useRef(path);
  // A reminder or a link can open another page meanwhile. It must not lie under the panel.
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    if (open) onClose();
  }, [path, open, onClose]);
  useLayoutEffect(() => {
    showSheet(id, open ? <Panel key={id} onClose={onClose} title={title}>{children}</Panel> : null);
  });
  useLayoutEffect(() => () => showSheet(id, null), [id]);
  return null;
}

/** Covers the whole screen, with the tab bar and the clock too. */
export function Cover({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const id = useId();
  const { hide } = useStatusLine();
  useBack(onClose);
  useLayoutEffect(() => showSheet(id, children));
  useLayoutEffect(() => {
    hide(true);
    return () => {
      showSheet(id, null);
      hide(false);
    };
  }, [id, hide]);
  return null;
}

export function Progress({ value, color, track, height = 6 }: { value: number; color?: string; track?: string; height?: number }) {
  const { c } = useTheme();
  const part = Math.min(1, Math.max(0, value));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }} style={{ height, borderRadius: height, backgroundColor: track ?? c.sunken, overflow: 'hidden' }}>
      <View style={{ width: `${part * 100}%`, height, borderRadius: height, backgroundColor: color ?? c.primary }} />
    </View>
  );
}

/** Runs `fn` when the component goes away, with the latest values. */
export function useLeave(fn: () => void) {
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  useEffect(() => () => latest.current(), []);
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.35 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  btn: { minHeight: 52, borderRadius: 26, paddingHorizontal: 22, paddingVertical: 12, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' },
  track: { width: 50, height: 30, borderRadius: 15, borderWidth: 1, justifyContent: 'center', paddingHorizontal: 3 },
  knob: { width: 22, height: 22, borderRadius: 11 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  choice: { flexDirection: 'row', borderRadius: 24, padding: 4 },
  choiceLine: { minHeight: 44, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  choiceItem: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 6 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, minHeight: 52 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 40, borderRadius: 20, borderWidth: 1, paddingHorizontal: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 11 },
  // The value goes under the title when they do not fit side by side.
  rowValue: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 2 },
  rowWords: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  rowIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, minHeight: 32 },
  box: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16 },
  note: { flexDirection: 'row', gap: 10, borderRadius: 14, padding: 14, marginTop: 14 },
  field: { minHeight: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 25, borderWidth: 1, paddingHorizontal: 16 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6, gap: 4 },
  rootBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 10, gap: 4 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 20, paddingTop: 12 },
});
