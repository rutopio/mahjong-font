import { CopyIcon, EyedropperIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { use, useRef, useState } from "react";
import type { Color } from "react-aria-components";
import {
  Button as AriaButton,
  Input as AriaInput,
  Label as AriaLabel,
  ColorPickerStateContext,
  parseColor,
} from "react-aria-components";
import { useTranslation } from "react-i18next";
import { COLOR_PICKER_LABELS } from "@/components/mahjong/color-picker-labels";
import { Swatch, swatchButtonClass } from "@/components/mahjong/swatch";
import {
  ColorArea,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  ColorSwatchPickerItem,
  ColorThumb,
  SliderTrack,
} from "@/components/ui/color";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useLang } from "@/hooks/use-lang";
import { PRESET_COLORS } from "@/lib/constants";
import { reportCopied, reportFailed } from "@/lib/feedback";
import { TRANSPARENT } from "@/lib/image-background";

function EyeDropperButton() {
  const state = use(ColorPickerStateContext);
  const labels = COLOR_PICKER_LABELS[useLang()];

  // @ts-expect-error - EyeDropper API may not be available
  if (!state || typeof EyeDropper === "undefined") {
    return null;
  }

  return (
    <AriaButton
      aria-label={labels.eyedropper}
      className="border-input bg-background hover:bg-hover focus-visible:ring-ring/50 inline-flex size-8 items-center justify-center rounded-md border text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px]"
      onPress={() => {
        // @ts-expect-error - EyeDropper API may not be available
        new EyeDropper()
          .open()
          .then((result: { sRGBHex: string }) =>
            state.setColor(parseColor(result.sRGBHex))
          );
      }}
    >
      <EyedropperIcon aria-hidden="true" />
    </AriaButton>
  );
}

interface ColorPickerPopoverProps {
  /** Hex color, or `transparent` where that is allowed. */
  color: string;
  onColorChange: (color: string) => void;
  presetColors?: readonly string[];
  allowTransparent?: boolean;
  label?: string;
}

/** Mounted by ColorPicker on first use, so it starts open. */
export function ColorPickerPopover({
  color,
  onColorChange,
  presetColors = PRESET_COLORS,
  allowTransparent,
  label,
}: ColorPickerPopoverProps) {
  const { t } = useTranslation();
  const labels = COLOR_PICKER_LABELS[useLang()];
  const pickerLabel = label ?? labels.picker;
  const isTransparent = color === TRANSPARENT;
  // White without opacity, so that picking plain white is still a change.
  const colorValue = parseColor(isTransparent ? "#ffffff00" : color).toFormat(
    "hsb"
  );
  const isDraggingRef = useRef(false);

  // Open after mounting so closing returns focus to this trigger.
  const [open, setOpen] = useState(false);
  useMountEffect(() => setOpen(true));

  const handleColorChange = (newColor: Color) => {
    onColorChange(newColor.toString("hex"));
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // A color drag may end outside the popover; keep it open.
        if (next || !isDraggingRef.current) setOpen(next);
      }}
    >
      <PopoverTrigger
        autoFocus
        aria-label={pickerLabel}
        className={swatchButtonClass}
      >
        <Swatch color={color} />
      </PopoverTrigger>
      <PopoverContent aria-label={pickerLabel} className="w-auto">
        <ColorPicker value={colorValue} onChange={handleColorChange}>
          <div
            onPointerDown={() => {
              isDraggingRef.current = true;
              // Wherever it ends, and after the click that follows.
              const end = () =>
                setTimeout(() => {
                  isDraggingRef.current = false;
                });
              window.addEventListener("pointerup", end, { once: true });
              window.addEventListener("pointercancel", end, { once: true });
            }}
          >
            <ColorArea
              aria-label={labels.area}
              colorSpace="hsb"
              xChannel="saturation"
              yChannel="brightness"
              className="h-48 w-full rounded-b-none border-b-0"
            >
              <ColorThumb className="z-50" />
            </ColorArea>
            <ColorSlider aria-label={labels.hue} colorSpace="hsb" channel="hue">
              <SliderTrack className="w-full rounded-t-none border-t-0">
                <ColorThumb className="top-1/2" />
              </SliderTrack>
            </ColorSlider>
          </div>

          <ColorField className="flex w-full gap-2">
            <AriaLabel className="sr-only">{labels.hex}</AriaLabel>
            <AriaInput
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border bg-transparent px-3 py-1 font-mono text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px]"
              placeholder="Hex"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.currentTarget.blur();
                }
              }}
            />
            <Button
              className="size-9"
              variant="ghost"
              aria-label={labels.copy}
              data-sound="none"
              data-plays="copy failure"
              onClick={async () => {
                const hex = colorValue.toString("hex");
                try {
                  await navigator.clipboard.writeText(hex);
                  reportCopied(labels.copied, { description: hex });
                } catch {
                  reportFailed(t("imgApi.copyFailed"));
                }
              }}
            >
              <CopyIcon aria-hidden="true" />
            </Button>
          </ColorField>

          <div className="grid grid-cols-6 gap-2">
            <EyeDropperButton />
            {allowTransparent && (
              <button
                type="button"
                aria-label={labels.transparent}
                aria-pressed={isTransparent}
                className="aria-pressed:ring-ring ring-offset-background focus-visible:ring-ring/50 inline-flex size-8 rounded-md outline-none focus-visible:ring-[3px] aria-pressed:ring-2 aria-pressed:ring-offset-1"
                onClick={() => onColorChange(TRANSPARENT)}
              >
                <Swatch color={TRANSPARENT} />
              </button>
            )}
            {presetColors.map((presetColor) => (
              <ColorSwatchPicker key={presetColor}>
                <ColorSwatchPickerItem color={presetColor}>
                  <ColorSwatch className="size-full" />
                </ColorSwatchPickerItem>
              </ColorSwatchPicker>
            ))}
          </div>
        </ColorPicker>
      </PopoverContent>
    </Popover>
  );
}
