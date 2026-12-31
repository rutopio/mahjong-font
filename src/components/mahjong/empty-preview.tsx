import { Button } from "@rutopio/ui/button";
import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import { PARENTHETICAL_SUFFIX_RE } from "@/components/mahjong/yaku-selector";
import { yakuExamples } from "@/lib/constants";
import { expandMahjongNotation } from "@/lib/mahjong-notation";
import type { Players } from "@/lib/score-hand";
import { cn } from "@/lib/utils";

const STARTERS = [
  "yaku.one_han.tanyao",
  "yaku.yakuman.kokushi",
  "yaku.yakuman.daisangen",
];

interface EmptyPreviewProps {
  players: Players;
  theme: string;
  tileColor: string;
  onSelect: (example: string) => void;
  /** Fits the low pane above the points of two columns. */
  isCompact: boolean;
}

/** What to do first, shown while there is nothing to preview. */
export function EmptyPreview({
  players,
  theme,
  tileColor,
  onSelect,
  isCompact,
}: EmptyPreviewProps) {
  const { t } = useTranslation();
  const { values } = yakuExamples[players];

  return (
    <div
      className={cn(
        "phone:gap-3 flex w-full flex-1 flex-col items-center justify-center gap-6 text-center",
        isCompact && "lg:not-short:gap-3"
      )}
    >
      <p className="text-base text-pretty">{t("ui.emptyHint")}</p>
      <div className="flex w-full flex-col items-center gap-3">
        <p
          className={cn(
            "text-muted-foreground phone:sr-only text-base",
            isCompact && "lg:not-short:sr-only"
          )}
        >
          {t("ui.emptyExamples")}
        </p>
        <div
          className={cn(
            "phone:flex-wrap phone:justify-center md:not-short:flex-col flex w-full max-w-sm gap-2",
            isCompact && "lg:not-short:flex-row lg:not-short:justify-center"
          )}
        >
          {STARTERS.map((key) => (
            <Button
              key={key}
              type="button"
              variant="outline"
              className={cn(
                "md:not-short:py-3 h-auto flex-col gap-2 px-4 py-2 text-base",
                isCompact && "lg:not-short:py-2"
              )}
              data-sound="select"
              onClick={() => onSelect(key)}
            >
              {t(key).replace(PARENTHETICAL_SUFFIX_RE, "")}
              <TileSvg
                text={expandMahjongNotation(values[key] ?? "")}
                theme={theme}
                tileColor={tileColor}
                className={cn(
                  "phone:hidden [&>svg]:h-7! [&>svg]:w-auto! [&>svg]:max-w-full",
                  isCompact && "lg:not-short:hidden"
                )}
              />
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
