// Draws a hand with its points as a table. The text uses system fonts, because
// a picture made from an SVG cannot load the fonts of the page.

import { EXPORT_LAYOUT_SIZE, type ExportLayout } from "./render-export-svg";
import { buildTilesContent } from "./render-tile-svg";
import type { ScoreSheet, ScoreTable } from "./score-sheet";
import type { TilesData } from "./tiles-data";

/** Width of a text in pixels. */
export type MeasureText = (
  text: string,
  size: number,
  weight: number,
  family: string
) => number;

interface RenderScoreSheetOptions {
  sheet: ScoreSheet;
  theme: string;
  tileColor: string;
  layout: ExportLayout;
  /** Decides whether the text is dark or light. */
  background?: string;
  data: TilesData;
  measure: MeasureText;
}

const HAN_FONTS: Record<string, string> = {
  "zh-TW": "'PingFang TC','Microsoft JhengHei','Noto Sans TC'",
  "zh-CN": "'PingFang SC','Microsoft YaHei','Noto Sans SC'",
  ko: "'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR'",
};
const JAPANESE_FONTS = "'Hiragino Sans','Yu Gothic','Noto Sans JP'";

const DEFAULT_WIDTH = 1600;
const PADDING = 64;
const TEXT_SIZE = 32;
const LINE_HEIGHT = 44;
const POINTS_SIZE = 88;
const ROW_PADDING = 8;
const CELL_PADDING = 24;
const GAP = 40;
const MAX_TILE_HEIGHT = 160;
const SMALL_TILE_HEIGHT = 40;
const MIN_SCALE = 0.3;

const WORDS_RE =
  /[\u2e80-\u9fff\uff00-\uffef]|[^\s\u2e80-\u9fff\uff00-\uffef]+\s*|\s+/g;

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function isDark(color: string): boolean {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) =>
    Number.parseInt(color.slice(start, start + 2), 16)
  );
  return red * 0.299 + green * 0.587 + blue * 0.114 < 128;
}

export function renderScoreSheet({
  sheet,
  theme,
  tileColor,
  layout,
  background,
  data,
  measure,
}: RenderScoreSheetOptions): string | null {
  const hand = buildTilesContent({ text: sheet.text, theme, tileColor, data });
  if (!hand) return null;

  const family = `system-ui,-apple-system,'Segoe UI',Roboto,${HAN_FONTS[sheet.language] ?? JAPANESE_FONTS},sans-serif`;
  const color = background && isDark(background) ? "#ffffff" : "#171717";
  const widthOf = (text: string, size = TEXT_SIZE, weight = 400) =>
    measure(text, size, weight, family);

  /**
   * `y` is the middle of the line. The measured length is fixed, because system
   * fonts are spaced differently at every zoom.
   */
  const drawText = (
    text: string,
    x: number,
    y: number,
    { size = TEXT_SIZE, weight = 400, end = false, opacity = 1 } = {}
  ) =>
    text
      ? `<text x="${x}" y="${y + size * 0.36}" font-size="${size}" font-weight="${weight}"` +
        ` textLength="${widthOf(text, size, weight)}" lengthAdjust="spacingAndGlyphs"` +
        `${end ? ' text-anchor="end"' : ""}${opacity < 1 ? ` fill-opacity="${opacity}"` : ""}>${escapeXml(text)}</text>`
      : "";
  const drawLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    opacity: number
  ) =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="2"/>`;

  const wrap = (text: string, width: number, weight = 400) => {
    const lines = [""];
    for (const word of text.match(WORDS_RE) ?? []) {
      const line = lines[lines.length - 1] ?? "";
      if (line && widthOf((line + word).trimEnd(), TEXT_SIZE, weight) > width) {
        lines.push(word);
      } else {
        lines[lines.length - 1] = line + word;
      }
    }
    return lines.map((line) => line.trim());
  };

  const drawTable = (
    table: ScoreTable,
    x: number,
    y: number,
    width: number
  ) => {
    const left = x + CELL_PADDING;
    const right = x + width - CELL_PADDING;
    const titleHeight = LINE_HEIGHT + ROW_PADDING * 3;
    let inner =
      drawText(table.title, left, y + titleHeight / 2, { weight: 700 }) +
      drawText(table.total, right, y + titleHeight / 2, {
        weight: 700,
        end: true,
      }) +
      drawLine(x, y + titleHeight, x + width, y + titleHeight, 0.3);
    let bottom = y + titleHeight;

    table.items.forEach(({ label, tiles, value }, index) => {
      const room = right - left - widthOf(value) - CELL_PADDING;
      const lines = wrap(label, room);
      const drawn =
        tiles && buildTilesContent({ text: tiles, theme, tileColor, data });
      const scale = drawn ? SMALL_TILE_HEIGHT / drawn.height : 0;
      let tilesX = left;
      if (drawn) {
        const after = widthOf(lines[lines.length - 1] ?? "") + 16;
        if (after + drawn.width * scale > room) lines.push("");
        else tilesX = left + after;
      }
      const height = lines.length * LINE_HEIGHT + ROW_PADDING * 2;
      if (index > 0) inner += drawLine(x, bottom, x + width, bottom, 0.1);
      const middleOf = (line: number) =>
        bottom + ROW_PADDING + (line + 0.5) * LINE_HEIGHT;
      lines.forEach((line, at) => {
        if (line) inner += drawText(line, left, middleOf(at));
      });
      if (drawn) {
        const top = middleOf(lines.length - 1) - SMALL_TILE_HEIGHT / 2;
        inner += `<g transform="translate(${tilesX} ${top}) scale(${scale})">${drawn.inner}</g>`;
      }
      inner += drawText(value, right, bottom + height / 2, {
        end: true,
        opacity: 0.7,
      });
      bottom += height;
    });
    return { inner, bottom };
  };

  const compose = (width: number, stacked: boolean) => {
    const handScale = Math.min(
      width / hand.width,
      MAX_TILE_HEIGHT / hand.maxRowHeight
    );
    let inner = `<g transform="scale(${handScale})">${hand.inner}</g>`;
    let y = hand.height * handScale + GAP;

    // Without a ceiling points can run to dozens of digits.
    const pointsWidth = widthOf(sheet.points, POINTS_SIZE, 700);
    const pointsSize = POINTS_SIZE * Math.min(1, width / (pointsWidth * 1.02));
    const summaryWeight = (index: number) => (index === 0 ? 700 : 400);
    const besidePoints = width - pointsWidth - GAP;
    const fits = sheet.summary.every(
      (line, index) =>
        widthOf(line, TEXT_SIZE, summaryWeight(index)) <= besidePoints
    );
    const lines = sheet.summary.flatMap((line, index) =>
      (fits ? [line] : wrap(line, width, summaryWeight(index))).map((text) => ({
        text,
        weight: summaryWeight(index),
      }))
    );
    const summaryHeight = lines.length * LINE_HEIGHT;
    const headHeight = fits ? Math.max(pointsSize, summaryHeight) : pointsSize;
    inner += drawText(sheet.points, 0, y + headHeight / 2, {
      size: pointsSize,
      weight: 700,
    });
    let lineY = fits
      ? y + (headHeight - summaryHeight) / 2
      : y + headHeight + GAP / 2;
    for (const { text, weight } of lines) {
      inner += drawText(text, fits ? width : 0, lineY + LINE_HEIGHT / 2, {
        weight,
        end: fits,
        opacity: weight === 700 ? 1 : 0.7,
      });
      lineY += LINE_HEIGHT;
    }
    y = Math.max(y + headHeight, lineY) + GAP * 0.8;

    const top = y;
    const columns = stacked ? 1 : sheet.tables.length;
    const columnWidth = width / columns;
    let bottom = y;
    sheet.tables.forEach((table, index) => {
      const drawn = drawTable(
        table,
        stacked ? 0 : index * columnWidth,
        stacked ? bottom : y,
        columnWidth
      );
      if (stacked && index > 0)
        inner += drawLine(0, bottom, width, bottom, 0.3);
      inner += drawn.inner;
      bottom = Math.max(bottom, drawn.bottom);
    });
    if (columns > 1) {
      inner += drawLine(columnWidth, top, columnWidth, bottom, 0.3);
    }
    inner += `<rect x="0" y="${top}" width="${width}" height="${bottom - top}" rx="12" fill="none" stroke="${color}" stroke-opacity="0.3" stroke-width="2"/>`;
    return { inner, height: bottom };
  };

  const size = layout === "default" ? null : EXPORT_LAYOUT_SIZE[layout];
  const canvasWidth = size?.width ?? DEFAULT_WIDTH;
  const room = canvasWidth - PADDING * 2;
  const stacked = layout === "story";
  let scale = 1;
  let content = compose(room, stacked);
  if (size) {
    // A wider sheet drawn smaller until all of it fits.
    while (
      content.height * scale > size.height - PADDING * 2 &&
      scale > MIN_SCALE
    ) {
      scale -= 0.02;
      content = compose(room / scale, stacked);
    }
  }
  const canvasHeight = size?.height ?? Math.ceil(content.height) + PADDING * 2;
  const offsetY = (canvasHeight - content.height * scale) / 2;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="0 0 ${canvasWidth} ${canvasHeight}" ` +
    `width="${canvasWidth}" height="${canvasHeight}">` +
    `<g transform="translate(${PADDING} ${offsetY}) scale(${scale})" fill="${color}" font-family="${family}">` +
    `${content.inner}</g></svg>`
  );
}
