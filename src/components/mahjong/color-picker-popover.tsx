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
  Dialog,
  DialogTrigger,
  Popover,
  parseColor,
} from "react-aria-components";
import { toast } from "sonner";
import { COLOR_PICKER_LABELS } from "@/components/mahjong/color-picker-labels";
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
import { useLang } from "@/hooks/use-lang";
import { PRESET_COLORS } from "@/lib/constants";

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
      className="border-input bg-background hover:bg-accent hover:text-accent-foreground inline-flex size-8 items-center justify-center rounded-md border text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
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
  /** Hex color. */
  color: string;
  onColorChange: (color: string) => void;
  presetColors?: readonly string[];
  label?: string;
}

/** Mounted by ColorPicker on first use, so it starts open. */
export function ColorPickerPopover({
  color,
  onColorChange,
  presetColors = PRESET_COLORS,
  label,
}: ColorPickerPopoverProps) {
  const labels = COLOR_PICKER_LABELS[useLang()];
  const pickerLabel = label ?? labels.picker;
  const colorValue = parseColor(color).toFormat("hsb");
  const isDraggingRef = useRef(false);

  // Open after mounting so closing returns focus to this trigger.
  const [open, setOpen] = useState(false);
  useMountEffect(() => setOpen(true));

  const handleColorChange = (newColor: Color) => {
    onColorChange(newColor.toString("hex"));
  };

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <AriaButton
        autoFocus
        aria-label={pickerLabel}
        className="size-7.5 rounded-md p-0 outline-none focus:ring focus:ring-offset-2"
        style={{ backgroundColor: color }}
      >
        <ColorSwatch />
      </AriaButton>
      <Popover
        placement="bottom"
        // A color drag may end outside the popover; keep it open.
        shouldCloseOnInteractOutside={() => !isDraggingRef.current}
      >
        <Dialog
          className="relative flex flex-col gap-4 rounded-lg border bg-white p-4 shadow-lg outline-none"
          aria-label={pickerLabel}
        >
          <ColorPicker value={colorValue} onChange={handleColorChange}>
            <div
              onPointerDown={() => {
                isDraggingRef.current = true;
              }}
              onPointerUp={() => {
                isDraggingRef.current = false;
              }}
              onPointerCancel={() => {
                isDraggingRef.current = false;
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
              <ColorSlider
                aria-label={labels.hue}
                colorSpace="hsb"
                channel="hue"
              >
                <SliderTrack className="w-full rounded-t-none border-t-0">
                  <ColorThumb className="top-1/2" />
                </SliderTrack>
              </ColorSlider>
            </div>

            <ColorField className="flex w-full gap-2">
              <AriaLabel className="sr-only">{labels.hex}</AriaLabel>
              <AriaInput
                className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-transparent px-2.5 py-1 font-mono text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px]"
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
                onClick={() => {
                  navigator.clipboard.writeText(colorValue.toString("hex"));
                  toast.success(labels.copied, {
                    description: `${colorValue.toString("hex")}`,
                  });
                }}
              >
                <CopyIcon aria-hidden="true" />
              </Button>
            </ColorField>

            <div className="grid grid-cols-6 gap-2">
              <EyeDropperButton />
              {presetColors.map((presetColor) => (
                <ColorSwatchPicker key={presetColor}>
                  <ColorSwatchPickerItem color={presetColor}>
                    <ColorSwatch className="size-full" />
                  </ColorSwatchPickerItem>
                </ColorSwatchPicker>
              ))}
            </div>
          </ColorPicker>
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
