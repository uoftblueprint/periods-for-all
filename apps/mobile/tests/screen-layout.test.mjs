// S4-08: shared phone/iPad layout rules (see src/foundation/screen-layout.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { getScreenLayout } from '../src/foundation/screen-layout.ts';

// availableWidth is the window width minus the screen's own padding (the daily log uses 80pt).
const layout = (windowWidth, windowHeight, textScale) =>
  getScreenLayout({ windowWidth, windowHeight, availableWidth: windowWidth - 80, textScale });

test('narrow iPhone uses one full-width column in both orientations, even at 200% text', () => {
  for (const [w, h] of [[320, 568], [568, 320], [375, 667], [667, 375]]) {
    for (const textScale of [1.25, 2]) {
      const result = layout(w, h, textScale);
      assert.equal(result.isTablet, false);
      assert.equal(result.columns, 1, `${w}x${h} at ${textScale}`);
      assert.equal(result.contentWidth, w - 80);
      assert.equal(result.columnWidth, w - 80);
    }
  }
});

test('iPad portrait keeps one centred column that widens with text, like the Figma 200% frame', () => {
  const large = layout(834, 1194, 1.25);
  assert.deepEqual(large, { isTablet: true, isLandscape: false, columns: 1, columnWidth: 450, contentWidth: 450 });
  const doubled = layout(834, 1194, 2);
  assert.equal(doubled.columns, 1);
  assert.equal(doubled.contentWidth, 720);
});

test('iPad landscape shows three cards at the Large default and two at 200% text', () => {
  const large = layout(1194, 834, 1.25);
  assert.equal(large.columns, 3);
  const doubled = layout(1194, 834, 2);
  assert.equal(doubled.columns, 2);
  for (const result of [large, doubled]) {
    assert.equal(result.contentWidth, 1194 - 80);
    // The cards and the gaps between them fill the row without overflowing.
    assert.equal(result.columnWidth * result.columns + 16 * (result.columns - 1), result.contentWidth);
  }
});

test('odd inputs still give one usable column', () => {
  for (const [available, textScale] of [[0, 1], [-10, 1], [500, Number.NaN], [500, 0]]) {
    const result = getScreenLayout({ windowWidth: 1194, windowHeight: 834, availableWidth: available, textScale });
    assert.ok(result.columns >= 1);
    assert.ok(result.columnWidth >= 0);
  }
});
