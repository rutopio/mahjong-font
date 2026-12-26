import {
  AlignCenterHorizontalIcon,
  AlignLeftIcon,
  AlignRightIcon,
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { TileAlign } from "@/lib/render-tile-svg";

interface AlignSelectorProps {
  align: TileAlign;
  onAlignChange: (value: TileAlign) => void;
}

export function AlignSelector({ align, onAlignChange }: AlignSelectorProps) {
  const { t } = useTranslation();

  return (
    <SegmentedControl
      aria-label={t("ui.previewAlign")}
      earlyAction="align"
      itemClassName="px-2"
      onValueChange={onAlignChange}
      options={[
        {
          value: "left",
          label: t("ui.alignLeft"),
          icon: <AlignLeftIcon className="size-4" aria-hidden="true" />,
        },
        {
          value: "center",
          label: t("ui.alignCenter"),
          icon: (
            <AlignCenterHorizontalIcon className="size-4" aria-hidden="true" />
          ),
        },
        {
          value: "right",
          label: t("ui.alignRight"),
          icon: <AlignRightIcon className="size-4" aria-hidden="true" />,
        },
      ]}
      value={align}
    />
  );
}
