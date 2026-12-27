import { lazy, Suspense, useState } from "react";
import { COLOR_PICKER_LABELS } from "@/components/mahjong/color-picker-labels";
import { Swatch, swatchButtonClass } from "@/components/mahjong/swatch";
import { useLang } from "@/hooks/use-lang";
import { DEFAULT_BACKGROUND, TRANSPARENT } from "@/lib/image-background";
import { isTouchDevice } from "@/lib/is-touch-device";
import { cn } from "@/lib/utils";

const ColorPickerPopover = lazy(() =>
  import("@/components/mahjong/color-picker-popover").then((m) => ({
    default: m.ColorPickerPopover,
  }))
);

interface ColorPickerProps {
  /** Hex color, or `transparent` where that is allowed. */
  color: string;
  onColorChange: (color: string) => void;
  presetColors?: readonly string[];
  /** Offer no color at all, reported as `transparent`. */
  allowTransparent?: boolean;
  label?: string;
}

/** Color swatch button; the picker itself downloads when it is first needed. */
export function ColorPicker(props: ColorPickerProps) {
  const { color, onColorChange, allowTransparent, label } = props;
  const labels = COLOR_PICKER_LABELS[useLang()];
  const pickerLabel = label ?? labels.picker;
  const [requested, setRequested] = useState(false);

  // Prefer the OS picker on touch devices to avoid popover drag and dismissal conflicts.
  if (isTouchDevice()) {
    const isTransparent = color === TRANSPARENT;
    const solidColor = isTransparent ? DEFAULT_BACKGROUND : color;
    return (
      <>
        {/* The OS picker knows no transparency, so it gets its own button. */}
        {allowTransparent && (
          <button
            type="button"
            aria-label={labels.transparent}
            aria-pressed={isTransparent}
            className={cn(
              swatchButtonClass,
              "aria-pressed:ring-ring m-0.5 aria-pressed:ring-2"
            )}
            onClick={() =>
              onColorChange(isTransparent ? DEFAULT_BACKGROUND : TRANSPARENT)
            }
          >
            <Swatch color={TRANSPARENT} />
          </button>
        )}
        <label
          className={cn(
            swatchButtonClass,
            "relative overflow-hidden",
            allowTransparent && "m-0.5"
          )}
        >
          <Swatch color={solidColor} />
          <input
            type="color"
            aria-label={pickerLabel}
            value={solidColor}
            onChange={(e) => onColorChange(e.target.value)}
            className="absolute inset-0 size-full opacity-0"
          />
        </label>
      </>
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
