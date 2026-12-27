import { useTranslation } from "react-i18next";

import {
  type MoveTiles,
  TileSvg,
  type TileTarget,
} from "@/components/mahjong/tile-svg";

interface MahjongPreviewProps {
  text: string;
  theme: string;
  tileColor: string;
  targets?: readonly TileTarget[];
  onMove?: MoveTiles;
}

export function MahjongPreview({
  text,
  theme,
  tileColor,
  targets,
  onMove,
}: MahjongPreviewProps) {
  const { t } = useTranslation();

  return (
    // A size container, so tall results shrink to the height the pane offers.
    <div className="[container-type:size] relative mx-auto flex min-h-14 w-full flex-1 items-center">
      <TileSvg
        text={text}
        theme={theme}
        tileColor={tileColor}
        limitTileHeight
        targets={targets}
        onMove={onMove}
        ariaLabel={
          text ? `${t("ui.mahjongPreview")}: ${text}` : t("ui.mahjongPreview")
        }
        className="[&>svg]:tile-shadow lg:not-short:[&>svg]:max-h-[min(var(--preview-lg-max-height),100cqh)] [&>svg]:h-auto [&>svg]:max-h-[min(var(--preview-max-height),100cqh)] [&>svg]:w-auto [&>svg]:max-w-full"
      />
    </div>
  );
}
