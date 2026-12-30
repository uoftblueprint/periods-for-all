// F01 independent checks with FAKE storage (no device storage involved).
// Real saving/loading and app-wide styling are checked after F05, F11 and F18 merge.

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  firstRunSettings,
  loadInitialSettings,
  saveSettingsSafely,
  SETTINGS_MESSAGES,
} from '../src/features/settings/settings-helpers.ts';
import { getAppearance } from '../src/features/settings/appearance.ts';

const defaults = { textSize: 'standard', colorScheme: 'light', reduceMotion: false };
const saved = { textSize: 'large', colorScheme: 'dark', reduceMotion: true };

test('nothing saved yet: uses the defaults with no error', async () => {
  const result = await loadInitialSettings(async () => null, defaults);
  assert.deepEqual(result, { settings: defaults, error: null });
});

test('saved preferences are used', async () => {
  const result = await loadInitialSettings(async () => saved, defaults);
  assert.deepEqual(result, { settings: saved, error: null });
});

test('load failure: uses the defaults and gives a safe message', async () => {
  const result = await loadInitialSettings(async () => {
    throw new Error('corrupt data');
  }, defaults);
  assert.deepEqual(result, { settings: defaults, error: SETTINGS_MESSAGES.loadFailed });
});

test('a successful save returns no error', async () => {
  const written = [];
  const error = await saveSettingsSafely(async (s) => { written.push(s); }, saved);
  assert.equal(error, null);
  assert.deepEqual(written, [saved]);
});

test('a failed save does not claim success', async () => {
  const error = await saveSettingsSafely(async () => {
    throw new Error('disk full');
  }, saved);
  assert.equal(error, SETTINGS_MESSAGES.saveFailed);
});

// S4-08: large text for first-run users, scaled once.
test('first run on a phone with normal text size starts at Large (1.25x), not more', () => {
  const settings = firstRunSettings(1);
  assert.deepEqual(settings, { textSize: 'large', colorScheme: 'light', reduceMotion: false });
  assert.equal(getAppearance(settings).fontScale, 1.25);
});

for (const systemFontScale of [1.25, 1.5, 2]) {
  test(`first run when the phone already enlarges text (${systemFontScale}x) keeps Standard, so text is not scaled twice`, () => {
    assert.equal(firstRunSettings(systemFontScale).textSize, 'standard');
  });
}

for (const systemFontScale of [0.85, 1.2, Number.NaN]) {
  test(`first run with system scale ${systemFontScale} still starts at Large`, () => {
    assert.equal(firstRunSettings(systemFontScale).textSize, 'large');
  });
}

test('a returning user\'s saved Standard is kept even though the first-run default is Large', async () => {
  const savedStandard = { textSize: 'standard', colorScheme: 'dark', reduceMotion: false };
  const result = await loadInitialSettings(async () => savedStandard, firstRunSettings(1));
  assert.deepEqual(result, { settings: savedStandard, error: null });
});
