import { Button } from "@rutopio/ui/button";
import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";

const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const ROWS = [
  { labelKey: "tilePicker.honors", suit: "z", count: 7 },
  { labelKey: "tilePicker.characters", suit: "m", count: 9 },
  { labelKey: "tilePicker.bamboo", suit: "s", count: 9 },
  { labelKey: "tilePicker.dots", suit: "p", count: 9 },
] as const;

interface TilePickerProps {
  theme: string;
  tileColor: string;
  onSelect: (tile: string) => void;
  onClear: () => void;
}

export function TilePicker({
  theme,
  tileColor,
  onSelect,
  onClear,
}: TilePickerProps) {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="tile-picker-heading"
      className="border-border bg-card w-full max-w-3xl rounded-xl border p-3 shadow-xs sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="tile-picker-heading" className="text-base font-semibold">
          {t("tilePicker.title")}
        </h2>
        <Button variant="ghost" size="sm" onClick={onClear}>
          {t("tilePicker.clear")}
        </Button>
      </div>

      <div className="space-y-4">
        {ROWS.map((row) => (
          <div key={row.suit}>
            <h3 className="text-muted-foreground mb-2 text-sm font-medium">
              {t(row.labelKey)}
            </h3>
            <div className="grid grid-cols-9 gap-1 sm:gap-2">
              {NUMBERS.map((number) => {
                if (number > row.count) {
                  return <span key={number} aria-hidden="true" />;
                }
                const tile = `${number}${row.suit}`;
                return (
                  <button
                    key={tile}
                    type="button"
                    aria-label={`${t(row.labelKey)} ${number} (${tile})`}
                    title={tile}
                    className="border-input bg-background hover:bg-accent focus-visible:ring-ring/50 flex h-12 min-w-0 items-center justify-center rounded-md border p-1 shadow-xs transition-colors duration-150 outline-none focus-visible:ring-[3px] sm:h-16 sm:p-1.5"
                    onClick={() => onSelect(tile)}
                  >
                    <TileSvg
                      text={tile}
                      theme={theme}
                      tileColor={tileColor}
                      className="flex size-full items-center justify-center [&>svg]:h-auto [&>svg]:max-h-full [&>svg]:w-auto [&>svg]:max-w-full"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div>
          <h3 className="text-muted-foreground mb-2 text-sm font-medium">
            {t("tilePicker.flowers")}
            <span className="ml-2 text-xs font-normal">
              {t("tilePicker.unavailable")}
            </span>
          </h3>
          <div className="grid grid-cols-9 gap-1 sm:gap-2" aria-hidden="true">
            {NUMBERS.map((number) => (
              <span
                key={number}
                className="border-border bg-muted/40 text-muted-foreground/60 flex h-12 items-center justify-center rounded-md border border-dashed text-xs sm:h-16"
              >
                {number}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
