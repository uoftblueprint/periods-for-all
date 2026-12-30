// F01: two small helpers used by settings-provider.tsx.
// They have no React in them, so they can be tested with fake storage.

import { FontScale } from '@/constants/theme';
import { defaultSettings, type Settings } from '@/foundation/contracts';

/** Messages that are safe to show on screen. */
export const SETTINGS_MESSAGES = {
  loadFailed: 'Could not load your saved preferences, so the defaults are being used.',
  saveFailed: 'Could not save your preferences. Your change is showing now but may be lost when the app restarts.',
} as const;

/**
 * S4-08: what someone sees before they have saved any preferences on this device.
 * The default is large text. React Native multiplies our text size by the phone's own text
 * size, so if the phone already enlarges text at least as much as 'large', we keep 'standard'
 * instead of scaling twice.
 */
export function firstRunSettings(systemFontScale: number): Settings {
  const systemAlreadyLarge = Number.isFinite(systemFontScale) && systemFontScale >= FontScale.large;
  return { ...defaultSettings, textSize: systemAlreadyLarge ? 'standard' : defaultSettings.textSize };
}

/**
 * Loads saved preferences when the app starts. Saved preferences are returned unchanged;
 * `defaults` is used only when nothing is saved or the read fails.
 */

export async function loadInitialSettings(
  load: () => Promise<Settings | null>,
  defaults: Settings,
): Promise<{ settings: Settings; error: string | null }> {
  try {
    const saved = await load();
    if (saved === null) {
      return { settings: defaults, error: null };
    }
    return { settings: saved, error: null };
  } catch {
    return { settings: defaults, error: SETTINGS_MESSAGES.loadFailed };
  }
}

/**
 * Saves preferences.
 * Returns null if the save worked, or an error message if it failed.
 */
export async function saveSettingsSafely(
  save: (settings: Settings) => Promise<void>,
  settings: Settings,
): Promise<string | null> {
  try {
    await save(settings);
    return null;
  } catch {
    return SETTINGS_MESSAGES.saveFailed;
  }
}
