import { lazy, Suspense, useState } from "react";
import { COLOR_PICKER_LABELS } from "@/components/mahjong/color-picker-labels";
import { Swatch, swatchButtonClass } from "@/components/mahjong/swatch";
import { useLang } from "@/hooks/use-lang";
import { isTouchDevice } from "@/lib/is-touch-device";
import { cn } from "@/lib/utils";

const ColorPickerPopover = lazy(() =>
  import("@/components/mahjong/color-picker-popover").then((m) => ({
    default: m.ColorPickerPopover,
  }))
);

interface ColorPickerProps {
  /** Hex color. */
  color: string;
  onColorChange: (color: string) => void;
  presetColors?: readonly string[];
  label?: string;
}

/** Color swatch button; the picker itself downloads when it is first needed. */
export function ColorPicker(props: ColorPickerProps) {
  const { color, onColorChange, label } = props;
  const labels = COLOR_PICKER_LABELS[useLang()];
  const pickerLabel = label ?? labels.picker;
  const [requested, setRequested] = useState(false);

  // Prefer the OS picker on touch devices to avoid popover drag and dismissal conflicts.
  if (isTouchDevice()) {
    return (
      <label className={cn(swatchButtonClass, "relative overflow-hidden")}>
        <Swatch color={color} />
        <input
          type="color"
          aria-label={pickerLabel}
          value={color}
          onChange={(e) => onColorChange(e.target.value)}
          className="absolute inset-0 size-full opacity-0"
        />
      </label>
    );
  }

  const swatch = (
    <button
      type="button"
      aria-label={pickerLabel}
      aria-haspopup="dialog"
      aria-expanded={false}
      className={swatchButtonClass}
      onClick={() => setRequested(true)}
    >
      <Swatch color={color} />
    </button>
  );
  if (!requested) return swatch;
  return (
    <Suspense fallback={swatch}>
      <ColorPickerPopover {...props} />
    </Suspense>
  );
}
