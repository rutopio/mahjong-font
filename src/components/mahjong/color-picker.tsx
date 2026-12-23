import { lazy, Suspense, useState } from "react";
import { COLOR_PICKER_LABELS } from "@/components/mahjong/color-picker-labels";
import { useLang } from "@/hooks/use-lang";
import { isTouchDevice } from "@/lib/is-touch-device";

const loadPopover = () => import("@/components/mahjong/color-picker-popover");
const ColorPickerPopover = lazy(() =>
  loadPopover().then((m) => ({ default: m.ColorPickerPopover }))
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
      <label
        className="relative inline-flex size-8 overflow-hidden rounded-md outline-none focus-within:ring focus-within:ring-offset-2"
        style={{ backgroundColor: color }}
      >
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

  const preload = () => {
    // A failed preload is retried when the picker opens.
    loadPopover().catch(() => {});
  };
  const swatch = (
    <button
      type="button"
      aria-label={pickerLabel}
      aria-haspopup="dialog"
      aria-expanded={false}
      className="size-8 rounded-md p-0 outline-none focus:ring focus:ring-offset-2"
      style={{ backgroundColor: color }}
      onPointerEnter={preload}
      onFocus={preload}
      onClick={() => setRequested(true)}
    />
  );
  if (!requested) return swatch;
  return (
    <Suspense fallback={swatch}>
      <ColorPickerPopover {...props} />
    </Suspense>
  );
}
