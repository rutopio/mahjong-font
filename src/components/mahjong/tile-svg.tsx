import { type CSSProperties, Suspense, use, useDeferredValue } from "react";

import { DEFAULT_TILE_COLOR } from "@/lib/constants";
import {
  buildTilesContent,
  renderTilesSvgContent,
  type TileAlign,
} from "@/lib/render-tile-svg";
import { loadTilesData, readTilesData } from "@/lib/tiles-data";

interface TileSvgProps {
  /** Already transformed notation string (e.g. "1m2m3m"). */
  text: string;
  theme: string;
  tileColor?: string;
  className?: string;
  ariaLabel?: string;
  limitTileHeight?: boolean;
  align?: TileAlign;
}

function TileSvgContent({
  text,
  theme,
  tileColor = DEFAULT_TILE_COLOR,
  className,
  ariaLabel,
  limitTileHeight,
  align,
}: TileSvgProps) {
  const data = readTilesData(theme, text) ?? use(loadTilesData(theme, text));
  const content = buildTilesContent({ text, theme, tileColor, data, align });
  const svg = content ? renderTilesSvgContent(content) : "";
  const previewStyle =
    limitTileHeight && content && content.maxRowHeight > 0
      ? ({
          "--preview-max-height": `calc(${content.height / content.maxRowHeight} * 3.5rem)`,
          "--preview-lg-max-height": `calc(${content.height / content.maxRowHeight} * 6rem)`,
        } as CSSProperties)
      : undefined;

  const ariaProps = ariaLabel
    ? ({ role: "img", "aria-label": ariaLabel } as const)
    : ({ "aria-hidden": true } as const);

  return (
    <div
      {...ariaProps}
      className={className}
      style={previewStyle}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, locally generated SVG
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function TileSvg(props: TileSvgProps) {
  // Keep the previous tiles on screen while newly needed outlines download.
  const previous = useDeferredValue(props);
  const shown = readTilesData(props.theme, props.text) ? props : previous;
  const ariaProps = props.ariaLabel
    ? ({ role: "img", "aria-label": props.ariaLabel } as const)
    : ({ "aria-hidden": true } as const);

  return (
    <Suspense fallback={<div {...ariaProps} className={props.className} />}>
      <TileSvgContent {...shown} />
    </Suspense>
  );
}
