import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSettingsStore } from '../store/useSettingsStore';

const on = () => Platform.OS !== 'web' && useSettingsStore.getState().haptics;
const safe = (p: Promise<void>) => p.catch(() => undefined);

export const haptic = {
  key: () => on() && safe(Haptics.selectionAsync()),
  tick: () => on() && safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  error: () => on() && safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  success: () => on() && safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => on() && safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
