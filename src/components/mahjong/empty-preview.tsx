import { Button } from "@rutopio/ui/button";
import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import { PARENTHETICAL_SUFFIX_RE } from "@/components/mahjong/yaku-selector";
import { yakuExamples } from "@/lib/constants";
import { expandMahjongNotation } from "@/lib/mahjong-notation";
import type { Players } from "@/lib/score-hand";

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
}

/** What to do first, shown while there is nothing to preview. */
export function EmptyPreview({
  players,
  theme,
  tileColor,
  onSelect,
}: EmptyPreviewProps) {
  const { t } = useTranslation();
  const { values } = yakuExamples[players];

  return (
    <div className="phone:gap-3 lg:not-short:gap-3 flex w-full flex-1 flex-col items-center justify-center gap-6 text-center">
      <p className="text-base text-pretty">{t("ui.emptyHint")}</p>
      <div className="flex w-full flex-col items-center gap-3">
        <p className="text-muted-foreground phone:sr-only lg:not-short:sr-only text-base">
          {t("ui.emptyExamples")}
        </p>
        <div className="phone:flex-wrap phone:justify-center md:not-short:max-lg:flex-col lg:not-short:justify-center flex w-full max-w-sm gap-2">
          {STARTERS.map((key) => (
            <Button
              key={key}
              type="button"
              variant="outline"
              className="md:not-short:max-lg:py-3 h-auto flex-col gap-2 px-4 py-2 text-base"
              onClick={() => onSelect(key)}
            >
              {t(key).replace(PARENTHETICAL_SUFFIX_RE, "")}
              <TileSvg
                text={expandMahjongNotation(values[key] ?? "")}
                theme={theme}
                tileColor={tileColor}
                className="phone:hidden lg:not-short:hidden [&>svg]:h-7! [&>svg]:w-auto! [&>svg]:max-w-full"
              />
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
