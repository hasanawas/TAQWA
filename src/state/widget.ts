import { t } from '../i18n';
import { widgetPlan, type WidgetPlan } from '../lib/widget.ts';
import { namesOf, uses24 } from './clock';
import { hijriAdjust, type State } from './store';

/** What the widget shows from this moment on, or null before a place is chosen. */
export function widgetOf(s: State, from: number, days: number): WidgetPlan | null {
  return s.place && widgetPlan({
    place: s.place, calc: s.calc, names: namesOf(s.names), h24: uses24(s.look.clock), hijriAdjust: hijriAdjust(s),
    look: s.look.widget, countdown: s.look.widgetLeft, say: t,
    prayed: (date, p) => !!s.log[date]?.[p] && s.log[date]?.[p] !== 'missed',
  }, from, days);
}
