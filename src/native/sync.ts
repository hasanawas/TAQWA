// Keeps the phone's own list of notifications equal to what the user chose.
// The phone rings them by itself, so nothing depends on the internet or on the app being open.
import * as Application from 'expo-application';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import * as TaskManager from 'expo-task-manager';
import { useEffect } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { t } from '../i18n';
import { fitted, type Planned, type Sound } from '../lib/reminders.ts';
import { speak } from '../state/language';
import { comingUp, PLAN_KEYS } from '../state/plan';
import { get, load, onChange, type State } from '../state/store';
import { widgetOf } from '../state/widget';
import { showWidget } from './widget';

export const RINGS = true;

// iPhones keep only the next 64 notifications of an app, Android about 500.
const LIMIT = Platform.OS === 'ios' ? 60 : 400;
const DAYS = 30;
const TASK = 'keep-reminders';

const CHANNELS: Record<Sound, string> = { default: "Phone's sound", soft: 'Soft chime', own: 'A sound of your own', none: 'No sound' };
/** Android keeps the sound in a channel. There is one for the user's own sound, so it only has to be chosen once. */
const channelId = (sound: Sound, vibrate: boolean) => (sound === 'own' ? sound : `${sound}-${vibrate ? 'v' : 'q'}`);

async function makeChannels() {
  if (Platform.OS !== 'android') return;
  for (const sound of Object.keys(CHANNELS) as Sound[]) {
    for (const vibrate of sound === 'own' ? [true] : [true, false]) {
      await Notifications.setNotificationChannelAsync(channelId(sound, vibrate), {
        name: vibrate ? t(CHANNELS[sound]) : t('{sound}, no vibration', { sound: t(CHANNELS[sound]) }),
        importance: sound === 'none' && !vibrate ? Notifications.AndroidImportance.LOW : Notifications.AndroidImportance.HIGH,
        sound: sound === 'none' ? null : sound === 'soft' ? 'soft.wav' : 'default',
        enableVibrate: vibrate,
        vibrationPattern: vibrate ? [0, 250, 150, 250] : null,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }
  }
}

const content = (p: Pick<Planned, 'title' | 'body' | 'sound' | 'vibrate' | 'opens'>): Notifications.NotificationContentInput => ({
  title: p.title,
  body: p.body,
  sound: p.sound === 'none' ? false : p.sound === 'soft' ? 'soft.wav' : 'default',
  data: { opens: p.opens },
});

const hash = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36);
};

let running: Promise<void> | null = null;
let again = false;
/** Brings the phone's list up to date. Calls that arrive while it runs are joined into one more run. */
export function syncReminders(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await syncOnce().catch(() => {});
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

async function syncOnce() {
  const s = get();
  await speak(s.language);
  await showWidget(widgetOf(s, Date.now(), DAYS)).catch(() => {});
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;
  // Part of the key, because a reminder keeps the way it was planned: after the phone
  // allows exact times, or takes that back and drops them, each one has to be planned again.
  const delivery = !(await mayBeExact()) ? 'about' : s.exact ? 'alarmClock' : 'bestEffort';
  const wanted = new Map<string, Planned>();
  const key = (p: Planned) => `${p.at}|${p.id}|${hash(`${p.title}|${p.body}|${p.sound}|${p.vibrate}|${delivery}`)}`;
  const coming = comingUp(s, Date.now(), DAYS);
  const list = fitted(coming, s.reminders, LIMIT);
  for (const p of list) wanted.set(key(p), p);
  if (coming.length > LIMIT) {
    const last = coming[list.findIndex((p, i) => p !== coming[i]) - 1] ?? coming[LIMIT - 1]; // after this one, reminders are missing
    const note: Planned = { at: last.at + 60_000, id: 'more', title: t('Open Taqwa to keep your reminders'), body: t('Your phone only holds a set number of reminders. Opening the app once adds the next ones.'), sound: 'none', vibrate: false, opens: '/' };
    wanted.set(key(note), note);
  }
  await makeChannels();
  const held = await Notifications.getAllScheduledNotificationsAsync();
  const have = new Set<string>();
  for (const n of held) {
    if (wanted.has(n.identifier)) have.add(n.identifier);
    else await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  for (const [identifier, p] of wanted) {
    if (have.has(identifier)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: content(p),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: p.at,
        channelId: channelId(p.sound, p.vibrate),
        delivery: delivery === 'alarmClock' ? delivery : 'bestEffort',
      },
    });
  }
}

export async function mayNotify(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}
/** Asks the phone to allow notifications. Answers whether it did. */
export async function askToNotify(): Promise<boolean> {
  await makeChannels(); // Android only asks once a channel exists.
  const now = await Notifications.getPermissionsAsync();
  const { granted } = now.granted ? now : await Notifications.requestPermissionsAsync();
  if (granted) void syncReminders();
  return granted;
}
/** Without this permission, Android may hold a reminder back for up to an hour. */
export const mayBeExact = async () => Platform.OS !== 'android' || (await Notifications.getExactAlarmPermissionsAsync()).granted;
/** Opens the phone's page with the switch. Answers once the person is back in the app. */
export async function askToBeExact(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const { granted } = await Notifications.requestExactAlarmPermissionsAsync();
  if (granted) void syncReminders();
  return granted;
}

/** Android lets people pick any sound on their phone. */
export const OWN_SOUND = Platform.OS === 'android';
/** Opens the page of the phone where that sound is picked. */
export async function pickOwnSound() {
  await makeChannels();
  await Linking.sendIntent('android.settings.CHANNEL_NOTIFICATION_SETTINGS', [
    { key: 'android.provider.extra.APP_PACKAGE', value: Application.applicationId ?? '' },
    { key: 'android.provider.extra.CHANNEL_ID', value: channelId('own', true) },
  ]).catch(() => Linking.openSettings());
}

/** Shows a reminder right now, so its sound can be tried. */
export async function tryReminder(p: Pick<Planned, 'title' | 'body' | 'sound' | 'vibrate' | 'opens'>): Promise<boolean> {
  if (!(await askToNotify())) return false;
  await Notifications.scheduleNotificationAsync({ content: content(p), trigger: Platform.OS === 'android' ? { channelId: channelId(p.sound, p.vibrate) } : null });
  return true;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

// Now and then the phone wakes the app for a moment to add the next days.
TaskManager.defineTask(TASK, async () => {
  try {
    await load();
    await speak(get().language);
    await syncReminders();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Runs for as long as the app is open: follows every change, and opens the right page from a notification. */
export function useKeepReminders() {
  useEffect(() => {
    let seen: State = get();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void syncReminders(), 800);
    };
    soon();
    const stop = onChange(() => {
      const now = get();
      if (PLAN_KEYS.some((k) => now[k] !== seen[k])) soon();
      seen = now;
    });
    const active = AppState.addEventListener('change', (state) => state === 'active' && soon());
    BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 12 * 60 }).catch(() => {});
    return () => {
      clearTimeout(timer);
      stop();
      active.remove();
    };
  }, []);

  const response = Notifications.useLastNotificationResponse();
  const opens = response?.notification.request.content.data?.opens;
  const id = response?.notification.request.identifier;
  useEffect(() => {
    if (typeof opens !== 'string' || opens === '/') return;
    router.push(opens as '/');
    Notifications.clearLastNotificationResponse();
  }, [opens, id]);
}
