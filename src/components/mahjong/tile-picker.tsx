import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import { cn } from "@/lib/utils";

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
}

function TileButton({
  tile,
  label,
  theme,
  tileColor,
  onSelect,
  red = false,
}: TilePickerProps & { tile: string; label: string; red?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={tile}
      className={cn(
        "border-input bg-background hover:bg-accent focus-visible:ring-ring/50 flex h-12 min-w-0 items-center justify-center rounded-md border p-0.5 shadow-xs transition-colors duration-150 outline-none focus-visible:ring-[3px] sm:h-16 sm:p-1.5",
        red && "border-destructive/60"
      )}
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
}

export function TilePicker({ theme, tileColor, onSelect }: TilePickerProps) {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t("tilePicker.title")}
      className="border-border bg-card w-full max-w-3xl rounded-xl border p-2 shadow-xs sm:p-5"
    >
      <div className="space-y-2 sm:space-y-3">
        {ROWS.map((row) => (
          <fieldset
            key={row.suit}
            aria-label={t(row.labelKey)}
            className="min-w-0 border-0 p-0"
          >
            <div className="grid grid-cols-10 gap-0.5 sm:gap-2">
              {NUMBERS.map((number) => {
                if (row.suit === "z" && number === 8) {
                  return (
                    <TileButton
                      key="0z"
                      tile="0z"
                      label={`${t(row.labelKey)} ${t("tilePicker.faceDown")} (0z)`}
                      theme={theme}
                      tileColor={tileColor}
                      onSelect={onSelect}
                    />
                  );
                }
                if (number > row.count) {
                  return <span key={number} aria-hidden="true" />;
                }
                const tile = `${number}${row.suit}`;
                return (
                  <TileButton
                    key={tile}
                    tile={tile}
                    label={`${t(row.labelKey)} ${number} (${tile})`}
                    theme={theme}
                    tileColor={tileColor}
                    onSelect={onSelect}
                  />
                );
              })}
              {row.suit === "z" ? (
                <span aria-hidden="true" />
              ) : (
                <TileButton
                  tile={`5${row.suit}*`}
                  label={`${t(row.labelKey)} ${t("tilePicker.redFive")} (5${row.suit}*)`}
                  theme={theme}
                  tileColor={tileColor}
                  onSelect={onSelect}
                  red
                />
              )}
            </div>
          </fieldset>
        ))}
      </div>
    </section>
  );
}
