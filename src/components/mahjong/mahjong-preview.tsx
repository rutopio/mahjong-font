import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";

interface MahjongPreviewProps {
  text: string;
  theme: string;
  tileColor: string;
}

export function MahjongPreview({
  text,
  theme,
  tileColor,
}: MahjongPreviewProps) {
  const { t } = useTranslation();

  return (
    // A size container, so tall results shrink to the height the pane offers.
    <div className="[container-type:size] relative mx-auto flex min-h-14 w-full flex-1 items-center justify-center overflow-hidden">
      <TileSvg
        text={text}
        theme={theme}
        tileColor={tileColor}
        limitTileHeight
        ariaLabel={
          text ? `${t("ui.mahjongPreview")}: ${text}` : t("ui.mahjongPreview")
        }
        className="[&>svg]:h-auto [&>svg]:max-h-[min(var(--preview-max-height),100cqh)] [&>svg]:w-auto [&>svg]:max-w-full lg:[&>svg]:max-h-[min(var(--preview-lg-max-height),100cqh)]"
      />
    </div>
  );
}
