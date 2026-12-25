import { Platform } from 'react-native';

/** Whether this is a website, and not an app or a website that was put on the home screen. */
export const isWebsite = () =>
  Platform.OS === 'web' && typeof window !== 'undefined' && !window.matchMedia('(display-mode: standalone)').matches && !(navigator as { standalone?: boolean }).standalone;
