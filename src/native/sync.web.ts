// A browser cannot ring at a set time once the page is closed, so the web version
// only shows what the phone app would do.
import type { Planned } from '../lib/reminders.ts';

export const RINGS = false;
export function useKeepReminders() {}
export const syncReminders = async () => {};
export const mayNotify = async () => true;
export const askToNotify = async () => true;
export const mayBeExact = async () => true;
export const askToBeExact = async () => true;
export const OWN_SOUND = false;
export const pickOwnSound = async () => {};
export async function tryReminder(_: Pick<Planned, 'title' | 'body' | 'sound' | 'vibrate' | 'opens'>): Promise<boolean> {
  return false;
}
