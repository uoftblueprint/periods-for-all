// S4-08: shared phone/iPad layout guidance, following the Figma iPad and 200% text frames.
// - Phones use one full-width column, in portrait and landscape.
// - iPad portrait uses one centred column that gets wider as text gets bigger.
// - Landscape shows cards side by side (up to 3); bigger text means fewer, wider cards.
// It's a plain function so it can be tested without a device; screens pass in sizes they measured.

export const ScreenLayoutTokens = {
  /** A screen whose shortest side is at least this wide is laid out as a tablet. */
  tabletShortestSide: 600,
  /** Width of one card at 1x text, and how much wider it gets per 1x of extra text scale. */
  cardWidth: 320,
  cardWidthPerTextScale: 120,
  /** iPad portrait column width at 1x text (Figma: ~344pt cards); it grows with text scale. */
  tabletColumnWidth: 360,
  maxColumns: 3,
  gap: 16,
} as const;

export type ScreenLayout = {
  isTablet: boolean;
  isLandscape: boolean;
  /** How many cards to place side by side. */
  columns: number;
  /** Width of each card. */
  columnWidth: number;
  /** Width of the centred content area (cards, headers and actions line up with it). */
  contentWidth: number;
};

export function getScreenLayout({ windowWidth, windowHeight, availableWidth, textScale }: {
  /** The window size decides phone vs tablet and the orientation. */
  windowWidth: number;
  windowHeight: number;
  /** The width the screen actually has for its content (after its own padding). */
  availableWidth: number;
  /** Total text scale: the app's text size setting times the phone's own text size. */
  textScale: number;
}): ScreenLayout {
  const { gap, maxColumns } = ScreenLayoutTokens;
  const available = Math.max(0, availableWidth);
  const scale = Number.isFinite(textScale) && textScale > 0 ? textScale : 1;
  const isTablet = Math.min(windowWidth, windowHeight) >= ScreenLayoutTokens.tabletShortestSide;
  const isLandscape = windowWidth > windowHeight;

  // Bigger text needs wider cards, so fewer of them fit in a row.
  const cardWidth = ScreenLayoutTokens.cardWidth + ScreenLayoutTokens.cardWidthPerTextScale * Math.max(0, scale - 1);
  const fit = Math.floor((available + gap) / (cardWidth + gap));
  const columns = isLandscape ? Math.min(maxColumns, Math.max(1, fit)) : 1;

  // One column: phones use the full width; tablets keep a readable centred column.
  const contentWidth = columns > 1 || !isTablet
    ? available
    : Math.min(available, ScreenLayoutTokens.tabletColumnWidth * scale);
  const columnWidth = (contentWidth - gap * (columns - 1)) / columns;

  return { isTablet, isLandscape, columns, columnWidth, contentWidth };
}
