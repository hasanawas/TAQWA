// Choosing between the designs of a part of the app. Every design is shown as a small picture.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSize } from '../native/size';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Press, Txt } from './ui';

type Props<T extends string> = {
  label: string;
  options: readonly { id: T; label: string; picture: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  /** What a picture stands on: green as a wall, or light as a page. Without it the picture brings its own. */
  ground?: 'wall' | 'page';
  /** One under the other, for what needs the whole width. */
  wide?: boolean;
};
export function Designs<T extends string>({ label, options, value, onChange, ground, wide }: Props<T>) {
  const { c } = useTheme();
  // In a card the room is narrower than the page.
  const room = useSize().width - 72;
  const n = wide ? 1 : Math.min(options.length, room > 440 ? 6 : options.length === 4 ? 4 : 3);
  const each = wide ? room : Math.min(112, Math.floor((room - 2) / n));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={wide ? { gap: 16 } : styles.row}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Press key={o.id} feel="push" accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={o.label} onPress={() => onChange(o.id)} style={wide ? { gap: 6 } : [styles.one, { width: `${100 / n}%` }]}>
            <View style={[styles.frame, { borderColor: on ? c.primary : 'transparent' }]}>
              <View
                aria-hidden importantForAccessibility="no-hide-descendants"
                style={ground && [styles.picture, { width: each - 20, height: each - 20, backgroundColor: ground === 'wall' ? c.wall : c.sunken }]}
              >
                {o.picture}
              </View>
              {on && <View style={[styles.check, { backgroundColor: c.primary, borderColor: c.raised }]}><Icon name="check" size={13} color={c.onPrimary} /></View>}
            </View>
            <Txt kind="tiny" center most={1.3} fit={each - 4} color={on ? c.text : c.soft}>{o.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  one: { alignItems: 'center', gap: 5, maxWidth: 112 },
  frame: { borderWidth: 2, borderRadius: 20, padding: 3 },
  picture: { borderRadius: 15, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', top: -6, end: -6, width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
