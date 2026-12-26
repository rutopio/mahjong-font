import { type CSSProperties, Suspense, use, useDeferredValue } from "react";

import { DEFAULT_TILE_COLOR } from "@/lib/constants";
import {
  buildTilesContent,
  renderTilesSvgContent,
  type TilesContent,
} from "@/lib/render-tile-svg";
import { loadTilesData, readTilesData } from "@/lib/tiles-data";

/** A glyph that can be pressed, by its line and place in that line. */
export interface TileTarget {
  line: number;
  /** Negative counts from the end of the line. */
  glyph: number;
  label: string;
  pressed: boolean;
  onPress: () => void;
}

interface TileSvgProps {
  /** Already transformed notation string (e.g. "1m2m3m"). */
  text: string;
  theme: string;
  tileColor?: string;
  className?: string;
  ariaLabel?: string;
  limitTileHeight?: boolean;
  targets?: readonly TileTarget[];
}

const drawFaces = (rows: TilesContent["boxes"]) =>
  rows
    .flat()
    .filter(({ width, height }) => width > 0 && height > 0)
    .map(
      ({ x, y, width, height }) =>
        `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="60" fill="#fff"/>`
    )
    .join("");

function TileSvgContent({
  text,
  theme,
  tileColor = DEFAULT_TILE_COLOR,
  className,
  ariaLabel,
  limitTileHeight,
  targets,
}: TileSvgProps) {
  const data = use(loadTilesData(theme, text));
  const built = buildTilesContent({ text, theme, tileColor, data });
  // Monochrome tiles are outlines only; the preview gives them a white face, so
  // that they lie on its surface like the others. Images stay transparent.
  const content =
    built && limitTileHeight && theme === "monochrome"
      ? { ...built, inner: drawFaces(built.boxes) + built.inner }
      : built;
  const svg = content ? renderTilesSvgContent(content) : "";
  const previewStyle =
    limitTileHeight && content && content.maxRowHeight > 0
      ? ({
          "--preview-max-height": `calc(${content.height / content.maxRowHeight} * 3.5rem)`,
          "--preview-lg-max-height": `calc(${content.height / content.maxRowHeight} * 6rem)`,
        } as CSSProperties)
      : undefined;

  if (content && targets?.length) {
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset would change the layout
      <div
        role="group"
        aria-label={ariaLabel}
        className={className}
        style={previewStyle}
      >
        {/* biome-ignore lint/a11y/noSvgWithoutTitle: the group and its buttons are labeled */}
        <svg
          viewBox={`0 0 ${content.width} ${content.height}`}
          width={content.width}
          height={content.height}
        >
          <g
            // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, locally generated SVG
            dangerouslySetInnerHTML={{ __html: content.inner }}
          />
          {targets.map(({ line, glyph, label, pressed, onPress }) => {
            const box = content.boxes[line]?.at(glyph);
            return (
              box && (
                // biome-ignore lint/a11y/useSemanticElements: HTML buttons cannot be placed in an SVG
                <rect
                  key={`${line}:${glyph}`}
                  {...box}
                  rx={60}
                  role="button"
                  tabIndex={0}
                  aria-label={label}
                  aria-pressed={pressed}
                  className="hover:fill-foreground/10 focus-visible:stroke-ring cursor-pointer fill-transparent stroke-transparent [stroke-width:40] transition-[fill] outline-none"
                  onClick={onPress}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    onPress();
                  }}
                />
              )
            );
          })}
        </svg>
      </div>
    );
  }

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
