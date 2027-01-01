// The small pieces every screen is made of.
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { createContext, isValidElement, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type ScrollViewInstance, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rtl, t } from '../i18n';
import { fitWords, longestWord } from '../lib/fit.ts';
import { SHORT_MONTHS, type Day } from '../lib/time.ts';
import { tap } from '../native/haptics';
import { useFieldInSight } from '../native/keyboard';
import { side } from '../native/side';
import { useStatusLine } from '../native/status';
import { fieldFont, scriptFont, scriptOf } from '../native/scripts';
import { column, useMenu, useSize } from '../native/size';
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
      // No single word stands alone on the last line. Browsers know it from the style in public/index.html.
      lineBreakStrategyIOS="push-out"
      textBreakStrategy={typeof children === 'string' && children.length < 160 && !rest.numberOfLines ? 'balanced' : 'highQuality'}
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
      style={[{ fontFamily: F[font], fontSize: px, lineHeight: Math.round(px * height), color: color ?? c.text, writingDirection: 'rtl', textAlign: center ? 'center' : side('right') }, style, Platform.OS === 'ios' && roomForSigns(px, style)]}
    />
  );
}
/**
 * The signs of the Quran stand high above and deep below the letters. An iPhone cuts off what reaches out of the frame of a text,
 * so the frame is made larger, and the margins take the same away again.
 */
function roomForSigns(px: number, style: StyleProp<TextStyle>): TextStyle {
  const room = Math.round(px / 2);
  const { margin = 0, marginVertical = margin, marginTop = marginVertical, marginBottom = marginVertical } = StyleSheet.flatten(style) ?? {};
  return { paddingVertical: room, marginTop: Number(marginTop) - room, marginBottom: Number(marginBottom) - room };
}

// A browser can blend from one look to the next. Somebody who asked for less movement gets none, see public/index.html.
const EASE = Platform.OS === 'web' && ({ transitionProperty: 'opacity, transform, background-color, border-color', transitionDuration: '160ms' } as object);
/** Only a mouse hovers. */
type Touched = { pressed: boolean; hovered?: boolean };

type PressProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** No vibration. */
  quiet?: boolean;
  /** How it answers a finger: it dims, it gives way a little as buttons and cards do, or the whole line lights up. */
  feel?: 'dim' | 'push' | 'row';
};
export function Press({ style, onPress, quiet, feel = 'dim', children, ...rest }: PressProps) {
  const { c } = useTheme();
  const room = Platform.OS === 'web' ? rest.hitSlop : null;
  const around = typeof room === 'number' ? { top: room, bottom: room, left: room, right: room } : room;
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPress={onPress && ((e) => { if (!quiet) tap(); onPress(e); })}
      style={({ pressed, hovered }: Touched) => [
        style,
        EASE,
        feel === 'row' ? (pressed || hovered) && { backgroundColor: pressed ? c.touch : c.hover } : pressed ? (feel === 'push' ? styles.pushed : styles.pressed) : hovered && styles.hovered,
        rest.disabled && styles.disabled,
      ]}
    >
      {/* Browsers do not know hitSlop, the room around a button that also counts as the button. */}
      {around && <View style={{ position: 'absolute', top: -(around.top ?? 0), bottom: -(around.bottom ?? 0), left: -(around.left ?? 0), right: -(around.right ?? 0) }} />}
      {children}
    </Pressable>
  );
}

export function IconBtn({ icon, label, onPress, color, filled, size = 24, style }: { icon: IconName; label: string; onPress: () => void; color?: string; filled?: boolean; size?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <Press feel="row" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={[styles.iconBtn, style]}>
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
    <Press feel="push" onPress={onPress} disabled={disabled} accessibilityLabel={label} accessibilityState={{ disabled }} style={[styles.btn, { backgroundColor: bg }, style]}>
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Txt kind="strong" color={fg} center style={{ flexShrink: 1 }}>{title}</Txt>
    </Press>
  );
}

/** How a switch looks. */
function Knob({ on }: { on: boolean }) {
  const { c } = useTheme();
  const still = useReducedMotion();
  const x = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    x.value = still ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 160 });
  }, [on, still, x]);
  const way = rtl() ? -1 : 1;
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * way * 20 }] }));
  return (
    <View style={[styles.track, EASE, { backgroundColor: on ? c.primary : c.dark ? c.tone('#33524733') : c.tone('#C9CFC3'), borderColor: on ? c.primary : c.dark ? c.tone('#4B695C') : c.tone('#B4BCB0') }]}>
      <Animated.View style={[styles.knob, { backgroundColor: on ? c.onPrimary : c.dark ? c.tone('#A9BDB0') : '#FFFFFF' }, knob]} />
    </View>
  );
}
type ToggleProps = { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean };
const asSwitch = ({ on, onChange, label, disabled }: ToggleProps) =>
  ({ accessibilityRole: 'switch', accessibilityLabel: label, accessibilityState: { checked: on, disabled }, 'aria-checked': on, disabled, onPress: () => onChange(!on) }) as const;
export function Toggle(props: ToggleProps) {
  return <Press {...asSwitch(props)} hitSlop={8}><Knob on={props.on} /></Press>;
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
          <Press key={String(o.id)} feel="push" accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(o.id)} hitSlop={{ top: 4, bottom: 4 }} style={[tall ? styles.choiceLine : styles.choiceItem, on && { backgroundColor: c.primary }]}>
            <Txt kind="small" center color={on ? c.onPrimary : c.text} style={{ fontFamily: F.strong }}>{o.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

/** Inside a card a line reaches from edge to edge. Elsewhere it stands a little out, so that its words keep to the edge of the page. */
const InBox = createContext(false);
const useLine = () => {
  const boxed = useContext(InBox);
  return { style: boxed ? styles.boxed : styles.bare, edge: boxed ? 16 : 10 };
};
/** The thin line above a line of a list. It begins where the words begin. */
export function Divider({ start = 16, end = 0 }: { start?: number; end?: number }) {
  const { c } = useTheme();
  return <View pointerEvents="none" style={[styles.divider, { start, end, backgroundColor: c.line }]} />;
}

/** A white card. Lists always stand in one. A long list, which is only drawn where somebody is, makes its card out of `part`s. */
export function Box({ part, children, style }: { part?: 'top' | 'middle' | 'bottom'; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[styles.box, part && styles[part], { backgroundColor: c.raised, borderColor: c.line, boxShadow: part ? undefined : c.shade }, style]}><InBox.Provider value>{children}</InBox.Provider></View>;
}
/** The `part` of line `i` in a list of `n`. */
export const partOf = (i: number, n: number) => (n === 1 ? undefined : i === 0 ? 'top' : i === n - 1 ? 'bottom' : 'middle');

type CardProps = { children: ReactNode; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle> };
/** A white card for something to read or to look at. */
export function Card({ children, onPress, label, style }: CardProps) {
  const { c } = useTheme();
  const look = [styles.box, styles.card, { backgroundColor: c.raised, borderColor: c.line, boxShadow: c.shade }, style];
  return onPress ? <Press feel="push" accessibilityLabel={label} onPress={onPress} style={look}>{children}</Press> : <View style={look}>{children}</View>;
}

/** A small white card that opens something. Several of them stand beside each other in <Tiles>. */
export function Tile({ title, hint, icon, lead, onPress }: { title: string; hint?: string; icon?: IconName; lead?: ReactNode; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press feel="push" onPress={onPress} style={[styles.tile, { backgroundColor: c.raised, borderColor: c.line, boxShadow: c.shade }]}>
      {lead ?? (icon ? <Icon name={icon} size={20} color={c.primary} /> : null)}
      <View style={{ flex: 1 }}>
        <Txt size={15} numberOfLines={3} style={{ fontFamily: F.medium }}>{title}</Txt>
        {hint ? <Txt kind="tiny">{hint}</Txt> : null}
      </View>
    </Press>
  );
}

/** A list of choices, one per line, with room to explain each. */
export function Pick<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (id: T) => void }) {
  const { c } = useTheme();
  const line = useLine();
  return (
    <View accessibilityRole="radiogroup">
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <Press key={o.id} feel="row" accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(o.id)} style={[styles.pick, line.style]}>
            {i > 0 && <Divider start={line.edge} end={line.edge === 16 ? 0 : line.edge} />}
            <View style={{ flex: 1, gap: 2 }}>
              {/* A name in Arabic letters also begins where the others do. */}
              <Txt kind={on ? 'strong' : 'text'} style={rtl() ? undefined : { textAlign: 'left' }}>{o.label}</Txt>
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
    <Press feel="push" onPress={onPress} accessibilityState={{ selected: !!on }} aria-pressed={!!on} hitSlop={{ top: 4, bottom: 4 }} style={[styles.chip, { borderColor: on ? c.primary : c.line, backgroundColor: on ? c.primary : c.raised }]}>
      {icon && <Icon name={icon} size={17} color={on ? c.onPrimary : c.primary} />}
      <Txt kind="small" color={on ? c.onPrimary : c.text} style={{ fontFamily: F.medium }}>{label}</Txt>
    </Press>
  );
}

type RowProps = {
  title: string;
  hint?: string;
  icon?: IconName;
  /** Something else than an icon in front, 44 wide. */
  lead?: ReactNode;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  first?: boolean;
  danger?: boolean;
  /** False for something that happens right here and opens nothing. */
  arrow?: boolean;
  /** The most lines for the title and for the explanation. */
  lines?: number;
};
/** One line in a list: a title, maybe an explanation, and something on the right. A switch on the right is moved by touching anywhere on the line. */
export function Row({ title, hint, icon, lead, value, onPress, right, first, danger, arrow = true, lines }: RowProps) {
  const { c, fs } = useTheme();
  const line = useLine();
  const before = lead ? 56 : icon ? 48 : 0;
  const words = (
    <>
      <Txt numberOfLines={lines} style={{ fontFamily: F.medium }} color={danger ? c.danger : c.text}>{title}</Txt>
      {hint ? <Txt kind="small" numberOfLines={lines} style={{ marginTop: 1 }}>{hint}</Txt> : null}
    </>
  );
  const body = (
    <>
      {lead ? <View style={styles.rowLead}>{lead}</View> : icon ? (
        <View style={[styles.rowIcon, { backgroundColor: danger ? `${c.danger}18` : c.tint }]}>
          <Icon name={icon} size={20} color={danger ? c.danger : c.onTint} />
        </View>
      ) : null}
      {value ? (
        <View style={styles.rowValue}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: fs(110) }}>{words}</View>
          <Txt kind="small" style={{ maxWidth: '45%', textAlign: side(rtl() ? 'left' : 'right') }}>{value}</Txt>
        </View>
      ) : <View style={{ flex: 1 }}>{words}</View>}
      {onPress && !right && arrow ? <Icon name="caret-right" size={16} color={c.faint} /> : null}
    </>
  );
  const above = first ? null : <Divider start={line.edge + before} end={line.edge === 16 ? 0 : line.edge} />;
  const style = [styles.row, line.style];
  if (!right) return onPress ? <Press feel="row" onPress={onPress} style={style}>{above}{body}</Press> : <View style={style}>{above}{body}</View>;
  // A button may not sit inside another button, so what is on the right gets its own place.
  // It moves to a line of its own when it would leave too little room for large text.
  const left = [styles.rowWords, { flexBasis: fs(110) + before }];
  const toggle = isValidElement(right) && right.type === Toggle ? (right as ReactElement<ToggleProps>).props : null;
  if (toggle && !onPress) {
    return (
      <Press feel="row" {...asSwitch(toggle)} style={[style, { flexWrap: 'wrap' }]}>
        {above}
        <View style={left}>{body}</View>
        <View style={{ marginStart: 'auto' }}><Knob on={toggle.on} /></View>
      </Press>
    );
  }
  return (
    <View style={[style, { flexWrap: 'wrap' }]}>
      {above}
      {onPress ? <Press onPress={onPress} style={left}>{body}</Press> : <View style={left}>{body}</View>}
      {/* The words open a page and the switch does not, so a line parts them. */}
      <View style={[{ marginStart: 'auto' }, onPress && toggle && [styles.apart, { borderStartColor: c.line }]]}>{right}</View>
    </View>
  );
}

/** The last line of a card, which adds one more to it. */
export function AddRow({ title, hint, first, onPress }: { title: string; hint?: string; first?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const line = useLine();
  return (
    <Press feel="row" onPress={onPress} style={[styles.row, line.style]}>
      {!first && <Divider start={line.edge} end={line.edge === 16 ? 0 : line.edge} />}
      <Icon name="plus" size={20} color={c.primary} />
      <View style={{ flex: 1 }}>
        <Txt kind="strong" color={c.primary}>{title}</Txt>
        {hint ? <Txt kind="small">{hint}</Txt> : null}
      </View>
    </Press>
  );
}

/** What stands in a card without being a line of it keeps this far from its edges. */
export const inset: ViewStyle = { paddingHorizontal: 16, paddingVertical: 14 };

type SectionProps = {
  title?: string;
  /** Explains the title. */
  hint?: string;
  /** Stands below the group. */
  foot?: string;
  action?: ReactNode;
  /** What is inside stands in a card. Meant for lines of a list. */
  box?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};
/** A titled group of content. */
export function Section({ title, hint, foot, action, box, children, style }: SectionProps) {
  return (
    <View style={[{ marginTop: 28 }, style]}>
      {title ? (
        <View style={[styles.sectionHead, hint ? { marginBottom: 0 } : null]}>
          <Txt kind="heading" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
          {action}
        </View>
      ) : null}
      {hint ? <Txt kind="small" style={{ marginBottom: 10 }}>{hint}</Txt> : null}
      {box ? <Box>{children}</Box> : children}
      {foot ? <Txt kind="small" style={{ marginTop: 10 }}>{foot}</Txt> : null}
    </View>
  );
}

/** A part of a card or a panel with a small title of its own. */
export function Part({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  const line = useLine();
  return (
    <View style={[{ gap: 12 }, line.edge === 16 ? inset : { paddingTop: first ? 4 : 20 }]}>
      {!first && line.edge === 16 && <Divider />}
      <Txt kind="strong" accessibilityRole="header">{title}</Txt>
      {children}
    </View>
  );
}

/** The small button beside the title of a section. */
export const Aside = ({ title, label, onPress }: { title: string; label?: string; onPress: () => void }) => <Btn title={title} label={label} kind="plain" onPress={onPress} style={styles.aside} />;

/** Equal tiles beside each other, as many as fit when each is at least so wide. */
export function Tiles({ least, gap = 10, children, style }: { least: number; gap?: number; children: ReactNode[]; style?: StyleProp<ViewStyle> }) {
  const n = Math.max(1, Math.floor((useSize().width - 40 + gap) / (least + gap)));
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2, rowGap: gap }, style]}>
      {children.flat().filter(Boolean).map((x, i) => <View key={isValidElement(x) ? x.key : i} style={{ width: `${100 / n}%`, paddingHorizontal: gap / 2 }}>{x}</View>)}
    </View>
  );
}

/** A day as a leaf of a calendar, for the front of a line. */
export function Leaf({ day }: { day: Day }) {
  const { c } = useTheme();
  return (
    <View style={[styles.leaf, { backgroundColor: c.tint }]} aria-hidden>
      <Txt kind="number" size={18} most={1.15} center color={c.onTint} style={{ lineHeight: 21 }}>{String(day.d)}</Txt>
      <Txt kind="tiny" size={12} most={1.1} fit={42} center color={c.onTint} numberOfLines={1} style={{ lineHeight: 15 }}>{t(SHORT_MONTHS[day.m - 1])}</Txt>
    </View>
  );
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

/** Says what will stand here, while there is nothing yet. */
export function Empty({ icon, children, action }: { icon: IconName; children: string; action?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: c.tint }]}><Icon name={icon} size={28} color={c.onTint} /></View>
      <Txt center color={c.soft} style={{ maxWidth: 340 }}>{children}</Txt>
      {action}
    </View>
  );
}

/** A field shows that it is the one being written in. */
function useWriting(rest: TextInputProps) {
  const [on, setOn] = useState(false);
  const focus: { onFocus: NonNullable<TextInputProps['onFocus']>; onBlur: NonNullable<TextInputProps['onBlur']> } = {
    onFocus: (e) => { setOn(true); rest.onFocus?.(e); },
    onBlur: (e) => { setOn(false); rest.onBlur?.(e); },
  };
  return [on, focus] as const;
}
// The border says it, so the browser need not draw a frame of its own.
const PLAIN = Platform.OS === 'web' && ({ outlineStyle: 'none' } as object);

export function Field({ label, hint, style, ...rest }: TextInputProps & { label: string; hint?: string }) {
  const { c, fs } = useTheme();
  const [writing, focus] = useWriting(rest);
  return (
    <View style={{ gap: 6 }}>
      <Txt kind="small" color={c.text} style={{ fontFamily: F.medium }}>{label}</Txt>
      <TextInput
        allowFontScaling={false}
        accessibilityLabel={label}
        placeholderTextColor={c.soft}
        {...rest}
        {...focus}
        style={[
          styles.field, PLAIN, { borderColor: writing ? c.primary : c.line, backgroundColor: c.raised, color: c.text, fontFamily: fieldFont(rest) ?? F.text, fontSize: fs(16), textAlign: rtl() ? 'right' : undefined, writingDirection: rtl() ? 'rtl' : 'auto' },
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
  const [writing, focus] = useWriting({});
  return (
    <View style={[styles.search, { borderColor: writing ? c.primary : c.line, backgroundColor: c.raised }]}>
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
        {...focus}
        style={[{ flex: 1, minWidth: 0, height: 48, color: c.text, fontFamily: fieldFont({ value, placeholder }) ?? F.text, fontSize: fs(16, 1.35), textAlign: rtl() ? 'right' : undefined, writingDirection: rtl() ? 'rtl' : 'auto' }, PLAIN]}
      />
      {value ? <IconBtn icon="x" size={18} label={t('Clear search')} onPress={() => onChange('')} style={{ marginEnd: -10 }} /> : null}
    </View>
  );
}

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Top bar of a screen that was opened from another one. */
export function Bar({ title, right, back = true, color }: { title?: string; right?: ReactNode; back?: boolean; color?: string }) {
  const insets = useSafeAreaInsets();
  const wide = useMenu() !== 'bottom';
  return (
    <View style={[styles.bar, column, { paddingTop: insets.top + (wide ? 20 : 6) }]}>
      {back ? <IconBtn icon="arrow-left" label={t('Back')} onPress={goBack} color={color} /> : <View style={{ width: 12 }} />}
      <Txt kind="heading" numberOfLines={2} accessibilityRole="header" color={color} style={{ flex: 1, marginEnd: right ? 0 : 12 }}>{title}</Txt>
      {right}
    </View>
  );
}

/** A scrolling page with a top bar. Pass `root` for pages that sit in the bottom bar. */
export function Page({ title, right, root, children, footer, scrollRef, list }: { title: string; right?: ReactNode; root?: boolean; children?: ReactNode; footer?: ReactNode; scrollRef?: RefObject<ScrollViewInstance | null>; /** A long list that scrolls by itself, in place of `children`. */ list?: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useMenu() !== 'bottom';
  const own = useRef<ScrollViewInstance>(null);
  const scroll = scrollRef ?? own;
  const inSight = useFieldInSight(scroll);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      {root ? (
        <View style={[styles.rootBar, column, { paddingTop: insets.top + (wide ? 28 : 14) }]}>
          <Txt kind="title" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
          {right}
        </View>
      ) : (
        <Bar title={title} right={right} />
      )}
      {list ?? (
        <ScrollView ref={scroll} {...inSight} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[column, { paddingHorizontal: 20, paddingBottom: (root ? 24 : insets.bottom) + 32 }]}>
          {children}
        </ScrollView>
      )}
      {footer ? <View style={[styles.footer, { borderTopColor: c.line, backgroundColor: c.bg, paddingBottom: insets.bottom + 12 }]}><View style={column}>{footer}</View></View> : null}
    </KeyboardAvoidingView>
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
  const still = useReducedMotion();
  useLayoutEffect(() => {
    showSheet(id, open ? <Panel key={id} onClose={onClose} title={title}>{children}</Panel> : null, !still);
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
  pushed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  hovered: { opacity: 0.86 },
  disabled: { opacity: 0.35 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  btn: { minHeight: 52, borderRadius: 26, paddingHorizontal: 22, paddingVertical: 12, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' },
  track: { width: 50, height: 30, borderRadius: 15, borderWidth: 1, justifyContent: 'center', paddingHorizontal: 3 },
  knob: { width: 22, height: 22, borderRadius: 11 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  choice: { flexDirection: 'row', borderRadius: 24, padding: 4 },
  choiceLine: { minHeight: 44, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  choiceItem: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 6 },
  box: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  card: { padding: 18, gap: 12 },
  tile: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 56, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 10 },
  top: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  middle: { borderRadius: 0, borderTopWidth: 0, borderBottomWidth: 0 },
  bottom: { borderTopLeftRadius: 0, borderTopRightRadius: 0, borderTopWidth: 0 },
  boxed: { paddingHorizontal: 16 },
  bare: { marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 12 },
  divider: { position: 'absolute', top: 0, height: StyleSheet.hairlineWidth },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, minHeight: 56 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 40, borderRadius: 20, borderWidth: 1, paddingHorizontal: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 12 },
  // The value goes under the title when they do not fit side by side.
  rowValue: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 2 },
  rowWords: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  rowIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowLead: { width: 44, alignItems: 'center' },
  apart: { borderStartWidth: StyleSheet.hairlineWidth, paddingStart: 14, minHeight: 36, justifyContent: 'center' },
  leaf: { width: 44, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, minHeight: 32 },
  aside: { minHeight: 44, paddingHorizontal: 8, marginEnd: -8 },
  note: { flexDirection: 'row', gap: 10, borderRadius: 16, padding: 14, marginTop: 16 },
  empty: { alignItems: 'center', gap: 16, paddingHorizontal: 12, paddingVertical: 36 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  field: { minHeight: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 25, borderWidth: 1, paddingHorizontal: 16 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6, gap: 4 },
  rootBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 10, gap: 4 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 20, paddingTop: 12 },
});
