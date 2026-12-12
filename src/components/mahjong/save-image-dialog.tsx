import { CopyIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@rutopio/ui/dialog";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ColorPickerPopover } from "@/components/mahjong/color-picker-popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  readExportFormat,
  readExportLayout,
  writeExportFormat,
  writeExportLayout,
} from "@/lib/export-preferences";
import { appendImageApiOptions } from "@/lib/image-api-params";
import { encodeImageTilePath } from "@/lib/image-input";
import {
  DEFAULT_JPG_BACKGROUND,
  JPG_BACKGROUND_PRESETS,
} from "@/lib/jpg-background";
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

interface SaveImageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  text: string;
  theme: string;
  tileColor: string;
}

const layoutRadioClass =
  "h-auto flex-col gap-1.5 py-3 [&_svg:not([class*='size-'])]:size-6";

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

const FORMATS: ExportFormat[] = ["png", "jpg", "svg"];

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
  readyLabel,
}: {
  text: string;
  theme: string;
  tileColor: string;
  layout: ExportLayout;
  format: ExportFormat;
  backgroundColor: string;
  readyLabel: string;
}) {
  const [preview, setPreview] = useState<{
    svg: string;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void buildExportSvg({ text, theme, tileColor, layout }).then((svg) => {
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
  }, [text, theme, tileColor, layout]);

  return (
    <div
      className="[container-type:size] flex min-h-40 flex-1 items-center justify-center"
      role="img"
      aria-label={readyLabel}
    >
      {preview ? (
        <div
          className="border-input shrink-0 overflow-hidden rounded-md border"
          style={{
            aspectRatio: `${preview.width} / ${preview.height}`,
            width: `min(100cqw, calc(100cqh * ${preview.width / preview.height}))`,
            backgroundColor: format === "jpg" ? backgroundColor : "transparent",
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

export function SaveImageDialog({
  open,
  onOpenChange,
  text,
  theme,
  tileColor,
}: SaveImageDialogProps) {
  const { t } = useTranslation();
  const formatId = useId();
  const layoutId = useId();
  const layoutHintId = useId();
  const [format, setFormat] = useState<ExportFormat>(readExportFormat);
  const [layout, setLayout] = useState<ExportLayout>(readExportLayout);
  const [backgroundColor, setBackgroundColor] = useState(
    DEFAULT_JPG_BACKGROUND
  );

  const filename = text || "mahjong";
  const exportOpts = { text, theme, tileColor, filename, backgroundColor };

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
      await downloadExport(exportOpts, format, layout);
    } catch {
      toast.error(t("ui.saveAsImage"));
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
      await copyExport(
        { text, theme, tileColor, backgroundColor },
        format,
        layout
      );
      toast.success(
        format === "svg" ? t("ui.exportSvgCopied") : t("ui.imageCopied")
      );
    } catch {
      toast.error(t("ui.imageCopyFailed"));
    }
  };

  const handleCopyImageLink = async () => {
    const url = getImageApiUrl();
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("ui.imageLinkCopied"), { description: url });
    } catch {
      toast.error(t("imgApi.copyFailed"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(760px,calc(100dvh-2rem))] flex-col gap-4 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("ui.saveAsImage")}</DialogTitle>
          <DialogDescription>{t("ui.saveDescription")}</DialogDescription>
        </DialogHeader>

        <ExportCanvasPreview
          text={text}
          theme={theme}
          tileColor={tileColor}
          layout={layout}
          format={format}
          backgroundColor={backgroundColor}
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
                  "border-input bg-background hover:bg-muted/60 flex cursor-pointer flex-col items-center justify-center rounded-md border text-center shadow-xs transition-colors",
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
                <span className="text-sm font-medium">
                  {t(option.labelKey)}
                </span>
                {size ? (
                  <span className="text-muted-foreground text-xs font-normal">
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

        <div className="flex shrink-0 flex-wrap gap-2">
          <div className="bg-muted inline-flex h-9 shrink-0 rounded-lg p-[3px]">
            <RadioGroup
              aria-label={t("ui.exportFormat")}
              className="group after:bg-background has-focus-visible:after:ring-ring/50 relative inline-grid grid-cols-3 items-center gap-0 text-sm font-semibold after:absolute after:inset-y-0 after:w-1/3 after:rounded-md after:shadow-sm after:transition-[translate] after:duration-200 after:ease-out has-focus-visible:after:ring-[3px] data-[state=jpg]:after:translate-x-full data-[state=svg]:after:translate-x-[200%] motion-reduce:after:transition-none"
              data-state={format}
              onValueChange={(value) =>
                handleFormatChange(value as ExportFormat)
              }
              value={format}
            >
              {FORMATS.map((option) => (
                <label
                  key={option}
                  htmlFor={`${formatId}-${option}`}
                  className="text-muted-foreground data-active:text-foreground relative z-10 inline-flex h-full min-w-11 items-center justify-center px-2.5 whitespace-nowrap uppercase transition-colors select-none"
                  data-active={format === option ? "" : undefined}
                >
                  {option}
                  <RadioGroupItem
                    className="sr-only"
                    id={`${formatId}-${option}`}
                    value={option}
                  />
                </label>
              ))}
            </RadioGroup>
          </div>
          {format === "jpg" && (
            <div className="border-input flex h-9 shrink-0 items-center rounded-md border px-0.5">
              <ColorPickerPopover
                color={backgroundColor}
                onColorChange={setBackgroundColor}
                presetColors={JPG_BACKGROUND_PRESETS}
                label={t("ui.exportBackground")}
              />
            </div>
          )}
          <Button
            type="button"
            className="min-w-0 flex-1 gap-2"
            onClick={handleDownload}
          >
            <DownloadSimpleIcon aria-hidden="true" />
            {t("ui.exportDownload")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="hidden min-w-0 flex-1 gap-2 sm:inline-flex"
            onClick={handleCopyImage}
          >
            <CopyIcon aria-hidden="true" />
            {t("ui.exportCopyImage")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="hidden min-w-0 flex-1 gap-2 sm:inline-flex"
            onClick={handleCopyImageLink}
          >
            <CopyIcon aria-hidden="true" />
            <span className="truncate">{t("ui.copyTileImageUrl")}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
