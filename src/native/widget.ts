// Only Android has the widget so far, see widget.android.ts.
import type { WidgetPlan } from '../lib/widget.ts';

export type WidgetKind = 'next' | 'day';
export const HAS_WIDGET = false;
export async function showWidget(_: WidgetPlan | null) {}
export const canAddWidget = () => false;
export async function addWidget(_: WidgetKind): Promise<boolean> {
  return false;
}
