# Text size, buttons and iPad layout (S4-08)

Shared rules for new screens (Sprint 4 spoon screens included). Figma: Final Designs_iPhone and
Final Designs_iPad, including the "200% text" frames.

## Text size

- First-run users start at the existing **Large** text size (`FontScale.large` = 1.25), before and
  during onboarding. Saved choices always win; the defaults are never saved on their own.
- If the phone's own text size is already at least 1.25x, first run keeps **Standard**, because
  React Native multiplies our size by the phone's size and we don't want to scale twice.
- Write sizes as `base * appearance.fontScale`. Don't add extra scaling, and don't bump base sizes
  to make text "bigger by default".

## Buttons and controls (`ControlSize` in `constants/theme.ts`)

| Token | Value | Used for |
| --- | --- | --- |
| `buttonMinHeight` | 56 | Action buttons (`AppButton` without `selected`) |
| `chipMinHeight` | 48 | Choice chips (`AppButton` with `selected`) |
| `minTouchTarget` | 48 | Anything pressable, including icon and text-only buttons |
| `paddingHorizontal` / `chipPaddingHorizontal` | 24 / 16 | Side padding |
| `paddingVertical` | 12 | |
| `radius` | 999 | Pill shape |
| `labelSize` | 16 | Label before `fontScale` (20 at Large) |
| `borderWidth` / `selectedBorderWidth` | 1 / 3 | Selected chips also show a ✓ (not colour alone) |
| `focusOutlineWidth` / `focusOutlineOffset` | 3 / 2 | Keyboard focus ring, outside the border so it never looks like "selected" |

Use `AppButton` where you can. Labels must wrap, never be cut off.

## Phone and iPad layout (`getScreenLayout` in `foundation/screen-layout.ts`)

- **Phone** (shortest side < 600): one full-width column, in both orientations.
- **iPad portrait:** one centred column, 360pt at 1x text, getting wider as text grows.
- **Landscape:** cards side by side, up to 3. Bigger text means fewer, wider cards (2 at 200%).
- Pass the width you measured with `onLayout`, and the total text scale
  (`appearance.fontScale * useWindowDimensions().fontScale`).
- Only change widths between layouts. Don't change keys or element structure on rotation, or
  inputs remount and lose what the user typed. The daily log is the reference implementation.
- The Figma iPad landscape frames scroll sideways; we wrap cards onto new rows instead, so
  everything stays reachable by vertical scrolling and with a screen reader at 200% text.

## Spoon screens and navigation

- Spoon screens (S4-03 to S4-07, S5) use `AppButton`, `ControlSize` and `getScreenLayout` like the
  daily log, instead of their own sizes.
- The bottom tabs highlight the screen that is showing: on Spoons, the Spoons tab is the selected
  one (`accessibilityState={{ selected: true }}`), never Calendar. The Figma iPad frame shows
  Calendar there by mistake.
