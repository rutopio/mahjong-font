import { useTranslation } from "react-i18next";

import {
  type MoveTiles,
  TileSvg,
  type TileTarget,
} from "@/components/mahjong/tile-svg";
import {
  caretBeside,
  caretInRows,
  layoutRows,
  placeInRows,
  rowsText,
} from "@/lib/tile-rows";

interface PhonePreviewProps {
  text: string;
  theme: string;
  tileColor: string;
  targets: readonly TileTarget[];
  onMove: MoveTiles;
  /** Offset of the cursor in the text; without it, none shows. */
  caret?: number;
  onCaretChange: (next: { value: string; caret: number }) => void;
}

/** The hand over several rows, so that tiles are large enough to press. */
export function PhonePreview({
  text,
  theme,
  tileColor,
  targets,
  onMove,
  caret,
  onCaretChange,
}: PhonePreviewProps) {
  const { t } = useTranslation();
  const rows = layoutRows(text);
  let count = 0;
  const placed =
    caret === undefined
      ? targets.flatMap((target) => {
          const place = placeInRows(rows, target.line, target.glyph);
          return place ? [{ ...target, ...place }] : [];
        })
      : rows.flatMap(({ tokens }, line) =>
          tokens
            .filter((token) => token.hasGlyph)
            .flatMap((token, glyph): TileTarget[] =>
              token.isTile
                ? [
                    {
                      line,
                      glyph,
                      order: { group: 0, place: count++ },
                      label: t("ui.placeCaret", { tile: token.text }),
                      onPress: (side) =>
                        onCaretChange(caretBeside(text, token, side)),
                    },
                  ]
                : []
            )
        );

  return (
    <div className="[container-type:size] relative flex min-h-14 w-full flex-1 items-center justify-center">
      <TileSvg
        text={rowsText(rows)}
        theme={theme}
        tileColor={tileColor}
        limitTileHeight
        targets={placed}
        onMove={onMove}
        caret={caret === undefined ? undefined : caretInRows(rows, caret)}
        ariaLabel={`${t("ui.mahjongPreview")}: ${text}`}
        className="[&>svg]:tile-shadow [&>svg]:h-auto [&>svg]:max-h-[min(var(--preview-max-height)*1.25,100cqh)] [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:overflow-visible"
      />
    </div>
  );
}
