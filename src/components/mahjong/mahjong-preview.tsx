import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import type { TileAlign } from "@/lib/render-tile-svg";
import { cn } from "@/lib/utils";

interface MahjongPreviewProps {
  text: string;
  theme: string;
  tileColor: string;
  align: TileAlign;
}

const alignClass = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
} as const;

export function MahjongPreview({
  text,
  theme,
  tileColor,
  align,
}: MahjongPreviewProps) {
  const { t } = useTranslation();

  return (
    // A size container, so tall results shrink to the height the pane offers.
    <div
      className={cn(
        "[container-type:size] relative mx-auto flex min-h-14 w-full flex-1 items-center overflow-hidden",
        alignClass[align]
      )}
    >
      <TileSvg
        text={text}
        theme={theme}
        tileColor={tileColor}
        limitTileHeight
        align={align}
        ariaLabel={
          text ? `${t("ui.mahjongPreview")}: ${text}` : t("ui.mahjongPreview")
        }
        className="[&>svg]:h-auto [&>svg]:max-h-[min(var(--preview-max-height),100cqh)] [&>svg]:w-auto [&>svg]:max-w-full lg:[&>svg]:max-h-[min(var(--preview-lg-max-height),100cqh)]"
      />
    </div>
  );
}
