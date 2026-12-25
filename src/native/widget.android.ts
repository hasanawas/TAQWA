import { requireOptionalNativeModule } from 'expo';
import type { WidgetPlan } from '../lib/widget.ts';
import type { WidgetKind } from './widget';

// The code behind it is in modules/widget.
const phone = requireOptionalNativeModule<{
  show(plan: string): Promise<void>;
  canAdd(): boolean;
  add(kind: WidgetKind): Promise<boolean>;
}>('TaqwaWidget');

export const HAS_WIDGET = !!phone;
export async function showWidget(plan: WidgetPlan | null) {
  if (plan) await phone?.show(JSON.stringify(plan));
}
export const canAddWidget = () => !!phone?.canAdd();
export const addWidget = async (kind: WidgetKind) => (await phone?.add(kind)) ?? false;
