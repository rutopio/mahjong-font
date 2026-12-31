import {
  CopyIcon,
  DownloadSimpleIcon,
  FacebookLogoIcon,
  LinkIcon,
  ShareNetworkIcon,
  ThreadsLogoIcon,
  XLogoIcon,
} from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@rutopio/ui/dialog";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { play } from "tonette";
import { ColorPicker } from "@/components/mahjong/color-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogContent } from "@/components/ui/dialog-content";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  readExportBackground,
  readExportFormat,
  readExportLayout,
  readExportsScore,
  writeExportBackground,
  writeExportFormat,
  writeExportLayout,
  writeExportsScore,
} from "@/lib/export-preferences";
import { reportCopied, reportFailed } from "@/lib/feedback";
import { appendImageApiOptions } from "@/lib/image-api-params";
import { BACKGROUND_PRESETS, parseBackground } from "@/lib/image-background";
import { encodeImageTilePath } from "@/lib/image-input";
import type { ScoreSheet } from "@/lib/score-sheet";
import {
  canShareNatively,
  copyLink,
  shareNatively,
  shareToFacebook,
  shareToThreads,
  shareToX,
} from "@/lib/share-link";
import {
  buildExportSvg,
  copyExport,
  downloadExport,
  EXPORT_LAYOUT_SIZE,
  type ExportFormat,
  type ExportLayout,
} from "@/lib/tiles-export";
import { encodeToQuery } from "@/lib/url-state";
import { cn } from "@/lib/utils";

interface SaveShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  text: string;
  theme: string;
  tileColor: string;
  scoreSheet?: ScoreSheet;
  /** The address that opens the same tiles here. */
  getPageUrl: () => string;
}

const SITES = [
  {
    labelKey: "share.shareOnFacebook",
    Icon: FacebookLogoIcon,
    share: shareToFacebook,
  },
  { labelKey: "share.shareOnX", Icon: XLogoIcon, share: shareToX },
  {
    labelKey: "share.shareOnThreads",
    Icon: ThreadsLogoIcon,
    share: shareToThreads,
  },
];

const layoutRadioClass =
  "h-auto flex-col gap-2 py-3 [&_svg:not([class*='size-'])]:size-6";

const LAYOUTS: {
  value: ExportLayout;
  labelKey: string;
  sizeKey?: keyof typeof EXPORT_LAYOUT_SIZE;
}[] = [
  { value: "default", labelKey: "ui.exportLayoutDefault" },
  {
    value: "story",
    labelKey: "ui.exportLayoutStory",
    sizeKey: "story",
  },
  {
    value: "square",
    labelKey: "ui.exportLayoutSquare",
    sizeKey: "square",
  },
  {
    value: "wide",
    labelKey: "ui.exportLayoutWide",
    sizeKey: "wide",
  },
];

const FORMATS: ExportFormat[] = ["png", "svg"];

const LAYOUT_HINT_KEYS: Record<ExportLayout, string> = {
  default: "ui.exportLayoutHintDefault",
  story: "ui.exportLayoutHintStory",
  square: "ui.exportLayoutHintSquare",
  wide: "ui.exportLayoutHintWide",
};

function CanvasRatioIcon({
  canvasWidth,
  canvasHeight,
}: {
  canvasWidth: number;
  canvasHeight: number;
}) {
  const box = 24;
  const strokeWidth = 1.75;
  const available = box - strokeWidth;
  const scale = available / Math.max(canvasWidth, canvasHeight);
  const w = canvasWidth * scale - strokeWidth;
  const h = canvasHeight * scale - strokeWidth;
  const x = (box - w) / 2;
  const y = (box - h) / 2;

  return (
    <svg
      width={box}
      height={box}
      viewBox={`0 0 ${box} ${box}`}
      aria-hidden="true"
      className="text-current"
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2.5}
        ry={2.5}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
    </svg>
  );
}

function parseExportSvgSize(svg: string): { width: number; height: number } {
  const width = Number(svg.match(/\bwidth="(\d+)"/)?.[1]);
  const height = Number(svg.match(/\bheight="(\d+)"/)?.[1]);
  return {
    width: Number.isFinite(width) ? width : 1,
    height: Number.isFinite(height) ? height : 1,
  };
}

function ExportCanvasPreview({
  text,
  theme,
  tileColor,
  layout,
  format,
  backgroundColor,
  sheet,
  readyLabel,
}: {
  text: string;
  theme: string;
  tileColor: string;
  layout: ExportLayout;
  format: ExportFormat;
  backgroundColor: string;
  sheet?: ScoreSheet;
  readyLabel: string;
}) {
  const [preview, setPreview] = useState<{
    svg: string;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void buildExportSvg(
      { text, theme, tileColor, layout, backgroundColor, sheet },
      format
    ).then((svg) => {
      if (cancelled) return;
      if (!svg) {
        setPreview(null);
        return;
      }
      const { width, height } = parseExportSvgSize(svg);
      setPreview({ svg, width, height });
    });
    return () => {
      cancelled = true;
    };
  }, [text, theme, tileColor, layout, format, backgroundColor, sheet]);

  const background = parseBackground(backgroundColor);

  return (
    <div
      className="[container-type:size] flex min-h-40 flex-1 items-center justify-center"
      role="img"
      aria-label={readyLabel}
    >
      {preview ? (
        <div
          className={cn(
            "outline-input shrink-0 overflow-hidden rounded-md outline-1 -outline-offset-1",
            background === undefined && "bg-checker"
          )}
          style={{
            aspectRatio: `${preview.width} / ${preview.height}`,
            // An outline: a border would change the ratio of the picture.
            backgroundColor: background,
            width: `min(100cqw, calc(100cqh * ${preview.width / preview.height}))`,
          }}
        >
          <div
            className="size-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted local SVG export preview
            dangerouslySetInnerHTML={{ __html: preview.svg }}
          />
        </div>
      ) : (
        <span className="text-muted-foreground text-sm">{readyLabel}</span>
      )}
    </div>
  );
}

export function SaveShareDialog({
  open,
  onOpenChange,
  text,
  theme,
  tileColor,
  scoreSheet,
  getPageUrl,
}: SaveShareDialogProps) {
  const { t } = useTranslation();
  const layoutId = useId();
  const layoutHintId = useId();
  const [format, setFormat] = useState<ExportFormat>(readExportFormat);
  const [layout, setLayout] = useState<ExportLayout>(readExportLayout);
  const [backgroundColor, setBackgroundColor] = useState(readExportBackground);

  const filename = text || "mahjong";
  const [includesScore, setIncludesScore] = useState(readExportsScore);
  const sheet = includesScore ? scoreSheet : undefined;
  const exportOpts = {
    text,
    theme,
    tileColor,
    layout,
    backgroundColor,
    sheet,
  };

  const handleFormatChange = (value: ExportFormat) => {
    setFormat(value);
    writeExportFormat(value);
  };

  const handleLayoutChange = (value: ExportLayout) => {
    setLayout(value);
    writeExportLayout(value);
  };

  const handleDownload = async () => {
    try {
      const isSaved = await downloadExport(exportOpts, format, filename);
      if (isSaved) play("success");
    } catch {
      reportFailed(t("ui.saveAndShare"));
    }
  };

  const getImageApiUrl = () => {
    const params = new URLSearchParams(
      encodeToQuery({ input: text, theme, tileColor })
    );
    params.delete("tile");
    appendImageApiOptions(params, { layout, format, backgroundColor });
    const query = params.toString();
    return new URL(
      `/img/${encodeImageTilePath(text)}${query ? `?${query}` : ""}`,
      window.location.origin
    ).href;
  };

  const handleCopyImage = async () => {
    try {
      await copyExport(exportOpts, format);
      reportCopied(
        format === "svg" ? t("ui.exportSvgCopied") : t("ui.imageCopied")
      );
    } catch {
      reportFailed(t("ui.imageCopyFailed"));
    }
  };

  const handleCopyImageLink = async () => {
    const url = getImageApiUrl();
    try {
      await copyLink(url);
      reportCopied(t("ui.imageLinkCopied"), { description: url });
    } catch {
      reportFailed(t("imgApi.copyFailed"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(760px,calc(100dvh-2rem))] flex-col gap-4 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("ui.saveAndShare")}</DialogTitle>
          <DialogDescription>{t("ui.saveDescription")}</DialogDescription>
        </DialogHeader>

        <ExportCanvasPreview
          text={text}
          theme={theme}
          tileColor={tileColor}
          layout={layout}
          format={format}
          backgroundColor={backgroundColor}
          sheet={sheet}
          readyLabel={t("ui.mahjongPreview")}
        />

        <RadioGroup
          aria-label={t("ui.exportCanvas")}
          aria-describedby={layoutHintId}
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          onValueChange={(value) => handleLayoutChange(value as ExportLayout)}
          value={layout}
        >
          {LAYOUTS.map((option) => {
            const size = option.sizeKey && EXPORT_LAYOUT_SIZE[option.sizeKey];
            const selected = layout === option.value;
            return (
              <label
                key={option.value}
                htmlFor={`${layoutId}-${option.value}`}
                className={cn(
                  layoutRadioClass,
                  "border-input bg-background hover:bg-hover flex cursor-pointer flex-col items-center justify-center rounded-lg border text-center transition-colors",
                  selected &&
                    "border-primary ring-primary/30 text-foreground ring-[3px]"
                )}
              >
                {size && (
                  <CanvasRatioIcon
                    canvasWidth={size.width}
                    canvasHeight={size.height}
                  />
                )}
                <span className="text-sm font-semibold">
                  {t(option.labelKey)}
                </span>
                {size ? (
                  <span className="text-muted-foreground text-sm font-normal">
                    {t("ui.exportLayoutSize", {
                      ratio: size.ratioKey,
                      width: size.width,
                      height: size.height,
                    })}
                  </span>
                ) : null}
                <RadioGroupItem
                  className="sr-only"
                  id={`${layoutId}-${option.value}`}
                  value={option.value}
                />
              </label>
            );
          })}
        </RadioGroup>

        <p
          id={layoutHintId}
          aria-live="polite"
          className="text-muted-foreground shrink-0 text-center text-sm text-pretty"
        >
          {t(LAYOUT_HINT_KEYS[layout])}
        </p>

        {scoreSheet && (
          <label
            htmlFor={`${layoutId}-score`}
            className="flex shrink-0 cursor-pointer items-center gap-2 self-center py-1 text-base"
          >
            <Checkbox
              id={`${layoutId}-score`}
              checked={includesScore}
              onCheckedChange={(checked) => {
                setIncludesScore(checked);
                writeExportsScore(checked);
              }}
            />
            {t("ui.exportScore")}
          </label>
        )}

        <div className="flex shrink-0 flex-wrap gap-2">
          <SegmentedControl
            aria-label={t("ui.exportFormat")}
            itemClassName="min-w-11 px-3 text-sm uppercase"
            onValueChange={handleFormatChange}
            options={FORMATS.map((value) => ({ value, label: value }))}
            value={format}
          />
          <div className="border-input flex h-9 shrink-0 items-center rounded-lg border px-0.5">
            <ColorPicker
              color={backgroundColor}
              onColorChange={(color) => {
                setBackgroundColor(color);
                writeExportBackground(color);
              }}
              presetColors={BACKGROUND_PRESETS}
              allowTransparent
              label={t("ui.exportBackground")}
            />
          </div>
          <Button
            type="button"
            className="min-w-fit flex-1 gap-2"
            data-plays="success failure"
            onClick={handleDownload}
          >
            <DownloadSimpleIcon aria-hidden="true" />
            {t("ui.exportDownload")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="hidden min-w-fit flex-1 gap-2 sm:inline-flex"
            data-sound="none"
            data-plays="copy failure"
            onClick={handleCopyImage}
          >
            <CopyIcon aria-hidden="true" />
            {t("ui.exportCopyImage")}
          </Button>
          <div className="flex gap-2 max-sm:w-full">
            {/* The image URL can only draw the tiles. */}
            {!sheet && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="hidden sm:inline-flex"
                aria-label={t("ui.copyTileImageUrl")}
                title={t("ui.copyTileImageUrl")}
                data-sound="none"
                data-plays="copy failure"
                onClick={handleCopyImageLink}
              >
                <LinkIcon aria-hidden="true" />
              </Button>
            )}
            {canShareNatively() ? (
              <Button
                type="button"
                variant="outline"
                className="flex-1 gap-2 sm:flex-none"
                onClick={() => shareNatively(t("ui.toolTitle"), getPageUrl())}
              >
                <ShareNetworkIcon aria-hidden="true" />
                {t("share.share")}
              </Button>
            ) : (
              SITES.map(({ labelKey, Icon, share }) => (
                <Button
                  key={labelKey}
                  type="button"
                  variant="outline"
                  size="icon"
                  className="flex-1 sm:flex-none"
                  aria-label={t(labelKey)}
                  title={t(labelKey)}
                  onClick={() => share(getPageUrl())}
                >
                  <Icon aria-hidden="true" />
                </Button>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
