import {
  type CSSProperties,
  type PointerEvent,
  Suspense,
  use,
  useDeferredValue,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { DEFAULT_TILE_COLOR } from "@/lib/constants";
import {
  buildTilesContent,
  type GlyphBox,
  renderTilesSvgContent,
  type TilesContent,
} from "@/lib/render-tile-svg";
import { moveTile, placeTiles } from "@/lib/tile-rows";
import { loadTilesData, readTilesData } from "@/lib/tiles-data";
import { cn } from "@/lib/utils";

/** A glyph that can be pressed, by its line and place in that line. */
export interface TileTarget {
  line: number;
  /** Negative counts from the end of the line. */
  glyph: number;
  label: string;
  pressed?: boolean;
  /** Which half was pressed; the keyboard counts as after. */
  onPress?: (side: "before" | "after") => void;
  /** Its place among the tiles that it can trade places with. */
  order?: { group: number; place: number };
}

export type MoveTiles = (group: number, from: number, to: number) => void;

interface Drag {
  text: string;
  target: TileTarget;
  /** How far the pointer went, in the units of the picture. */
  x: number;
  y: number;
  over: TileTarget;
}

/** Pixels before a press becomes a drag. */
const DRAG_THRESHOLD = 6;

function distanceTo(box: GlyphBox, x: number, y: number) {
  return Math.hypot(
    Math.max(box.x - x, 0, x - box.x - box.width),
    Math.max(box.y - y, 0, y - box.y - box.height)
  );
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
  /** Lets targets with an order be dragged, or moved with the arrow keys. */
  onMove?: MoveTiles;
  /** A text cursor, by its line and the glyphs before it. */
  caret?: { line: number; glyph: number };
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
  onMove,
  caret,
}: TileSvgProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pressRef = useRef<{ x: number; y: number } | null>(null);
  const wasDraggedRef = useRef(false);
  const [dragging, setDragging] = useState<Drag | null>(null);
  /** A dropped tile on its way from the pointer to its new place. */
  const [landing, setLanding] = useState<
    | (Omit<Drag, "over" | "target"> & {
        tile: number;
      })
    | null
  >(null);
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

  const pen = caret && content?.pens[caret.line];

  // Changes from elsewhere, such as undo, end a drag.
  const drag = dragging?.text === text ? dragging : null;
  const settling = landing?.text === text ? landing : null;
  const places = drag || settling ? placeTiles(text) : [];
  const boxOf = (target: TileTarget) =>
    content?.boxes[target.line]?.at(target.glyph);
  /** Counted among all tiles of the picture. */
  const tileOf = (target: TileTarget) =>
    placeTiles(text).findIndex(
      ({ line, glyph }) => line === target.line && glyph === target.glyph
    );

  /** How far each tile, by its line and glyph, is from its place in the text. */
  const shifts = new Map<string, { x: number; y: number }>();
  let slot: { x: number; y: number } | undefined;
  let landingTile = -1;
  if (drag && content) {
    const from = tileOf(drag.target);
    const to = tileOf(drag.over);
    const order = places.map((_, index) => index);
    order.splice(to, 0, ...order.splice(from, 1));
    const next = from === to ? text : moveTile(text, from, to).value;
    const moved =
      from === to
        ? content
        : buildTilesContent({ text: next, theme, tileColor, data });
    const nextPlaces = placeTiles(next);
    order.forEach((tile, index) => {
      const old = places[tile];
      const place = nextPlaces[index];
      const a = old && content.boxes[old.line]?.[old.glyph];
      const b = place && moved?.boxes[place.line]?.[place.glyph];
      if (!(a && b)) return;
      const shift = { x: b.x - a.x, y: b.y - a.y };
      if (tile === from) slot = shift;
      shifts.set(
        `${old.line}:${old.glyph}`,
        tile === from ? { x: drag.x, y: drag.y } : shift
      );
    });
    landingTile = to;
  }
  const lifted = drag ? places[tileOf(drag.target)] : undefined;
  const landed = settling ? places[settling.tile] : undefined;

  const moving = lifted ?? landed;
  const isMoving = (place: { line: number; glyph: number }) =>
    place.line === moving?.line && place.glyph === moving.glyph;

  const startDrag = (event: PointerEvent<SVGRectElement>) => {
    wasDraggedRef.current = false;
    if (event.button !== 0 || !event.isPrimary) return;
    pressRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const continueDrag = (
    event: PointerEvent<SVGRectElement>,
    target: TileTarget
  ) => {
    const press = pressRef.current;
    const box = boxOf(target);
    const svgWidth = svgRef.current?.getBoundingClientRect().width;
    if (!(press && box && content && svgWidth)) return;
    const [dx, dy] = [event.clientX - press.x, event.clientY - press.y];
    if (!wasDraggedRef.current && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    wasDraggedRef.current = true;
    const scale = content.width / svgWidth;
    const x = dx * scale;
    const y = dy * scale;
    let over = target;
    let nearest = Infinity;
    for (const other of targets ?? []) {
      const otherBox = boxOf(other);
      if (!otherBox || other.order?.group !== target.order?.group) continue;
      const distance = distanceTo(
        otherBox,
        box.x + box.width / 2 + x,
        box.y + box.height / 2 + y
      );
      if (distance < nearest) {
        nearest = distance;
        over = other;
      }
    }
    // Rendered at once: a quick release has to see the last move.
    flushSync(() => {
      setLanding(null);
      setDragging({ text, target, x, y, over });
    });
  };
  const endDrag = (isDropped: boolean) => {
    pressRef.current = null;
    setDragging(null);
    if (!(drag && slot && isDropped)) return;
    const { target, over } = drag;
    if (!(target.order && over.order)) return;
    const from = tileOf(target);
    setLanding({
      text:
        from === landingTile ? text : moveTile(text, from, landingTile).value,
      tile: landingTile,
      x: drag.x - slot.x,
      y: drag.y - slot.y,
    });
    if (target.order.place !== over.order.place) {
      onMove?.(target.order.group, target.order.place, over.order.place);
    }
  };

  if (content && (targets?.length || pen)) {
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
          ref={svgRef}
          overflow="visible"
          // Touch scrolling can only be turned off for the picture as a whole.
          className={cn(
            onMove &&
              targets?.some((target) => target.order) &&
              "touch-none select-none"
          )}
          viewBox={`0 0 ${content.width} ${content.height}`}
          width={content.width}
          height={content.height}
        >
          {drag || settling ? (
            content.drawings
              .flatMap((row, line) =>
                row.map((drawing, glyph) => ({ ...drawing, line, glyph }))
              )
              // The one that moves goes over the others.
              .sort((a, b) => Number(isMoving(a)) - Number(isMoving(b)))
              .map(({ x, y, paths, line, glyph }) => {
                const isLifted =
                  lifted?.line === line && lifted.glyph === glyph;
                const isLanding =
                  landed?.line === line && landed.glyph === glyph;
                const shift = shifts.get(`${line}:${glyph}`);
                const box = content.boxes[line]?.[glyph];
                return (
                  <g
                    key={`${line}:${glyph}`}
                    className={cn(
                      drag &&
                        !isLifted &&
                        "transition-transform duration-150 ease-out motion-reduce:transition-none",
                      isLanding && "animate-tile-landing"
                    )}
                    style={
                      {
                        transform:
                          shift && `translate(${shift.x}px, ${shift.y}px)`,
                        ...(isLanding &&
                          settling && {
                            "--landing-x": `${settling.x}px`,
                            "--landing-y": `${settling.y}px`,
                          }),
                      } as CSSProperties
                    }
                    onAnimationEnd={() => setLanding(null)}
                    // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, locally generated SVG
                    dangerouslySetInnerHTML={{
                      __html:
                        (box && theme === "monochrome" && limitTileHeight
                          ? drawFaces([[box]])
                          : "") +
                        `<g transform="translate(${x} ${y}) scale(1 -1)">${paths}</g>`,
                    }}
                  />
                );
              })
          ) : (
            <g
              // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, locally generated SVG
              dangerouslySetInnerHTML={{ __html: content.inner }}
            />
          )}
          {targets?.map((target) => {
            const { line, glyph, label, pressed, order, onPress } = target;
            const isMovable = order && onMove;
            const box = content.boxes[line]?.at(glyph);
            return (
              box && (
                // biome-ignore lint/a11y/useSemanticElements: HTML buttons cannot be placed in an SVG
                <rect
                  key={
                    order ? `${order.group}/${order.place}` : `${line}:${glyph}`
                  }
                  data-place={order && `${order.group}/${order.place}`}
                  {...box}
                  rx={60}
                  role="button"
                  tabIndex={0}
                  aria-label={label}
                  aria-pressed={pressed}
                  aria-keyshortcuts={
                    isMovable ? "ArrowLeft ArrowRight" : undefined
                  }
                  className={cn(
                    "focus-visible:stroke-ring cursor-pointer fill-transparent stroke-transparent [stroke-width:40] transition-[fill] outline-none",
                    !drag && "hover:fill-foreground/10",
                    isMovable && !onPress && "cursor-grab",
                    drag && "cursor-grabbing"
                  )}
                  onPointerDown={isMovable && startDrag}
                  onPointerMove={
                    isMovable && ((event) => continueDrag(event, target))
                  }
                  onPointerUp={() => endDrag(true)}
                  onPointerCancel={() => endDrag(false)}
                  onClick={(event) => {
                    // A drag ends with a click too.
                    if (!onPress || wasDraggedRef.current) return;
                    const { left, width } =
                      event.currentTarget.getBoundingClientRect();
                    onPress(
                      event.clientX < left + width / 2 ? "before" : "after"
                    );
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && drag) {
                      event.preventDefault();
                      endDrag(false);
                      return;
                    }
                    const step =
                      { ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0;
                    if (step && isMovable && !drag) {
                      event.preventDefault();
                      const next = svgRef.current?.querySelector<SVGElement>(
                        `[data-place="${order.group}/${order.place + step}"]`
                      );
                      if (!next) return;
                      onMove(order.group, order.place, order.place + step);
                      // The tile will be drawn there.
                      next.focus();
                      return;
                    }
                    if (event.key !== "Enter" && event.key !== " ") return;
                    if (!onPress) return;
                    event.preventDefault();
                    onPress("after");
                  }}
                />
              )
            );
          })}
          {pen && !drag && (
            <rect
              // Starts over when it moves, so that it is visible right away.
              key={`${caret.line}:${caret.glyph}`}
              x={(pen.stops[caret.glyph] ?? pen.stops.at(-1) ?? 0) - 22}
              y={pen.y - 50}
              width={44}
              height={content.maxRowHeight + 100}
              rx={22}
              className="animate-caret pointer-events-none fill-red-600"
            />
          )}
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
