import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import { cn } from "@/lib/utils";

const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const MODIFIABLE_TILE_AT_END = /(?:0[mpsz]|[1-9][mps]|[1-7]z|5[mps]\*)$/i;
const ROWS = [
  { labelKey: "tilePicker.honors", suit: "z", count: 7 },
  { labelKey: "tilePicker.characters", suit: "m", count: 9 },
  { labelKey: "tilePicker.bamboo", suit: "s", count: 9 },
  { labelKey: "tilePicker.dots", suit: "p", count: 9 },
] as const;

interface TilePickerProps {
  input: string;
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
}: Omit<TilePickerProps, "input"> & {
  tile: string;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={tile}
      className="border-input bg-background hover:bg-accent focus-visible:ring-ring/50 flex h-12 min-w-0 items-center justify-center rounded-md border p-0.5 shadow-xs transition-colors duration-150 outline-none focus-visible:ring-[3px] sm:h-16 sm:p-1.5"
      onClick={() => onSelect(tile)}
    >
      <TileSvg
        text={tile}
        theme={theme}
        tileColor={tileColor}
        className={cn(
          "flex size-full items-center justify-center [&>svg]:h-auto [&>svg]:w-auto",
          tile.endsWith(".")
            ? "[&>svg]:max-h-[63%] [&>svg]:max-w-[84%]"
            : "[&>svg]:max-h-full [&>svg]:max-w-full"
        )}
      />
    </button>
  );
}

function NotationButton({
  token,
  symbol,
  label,
  shortLabel,
  disabled,
  wide = false,
  onSelect,
}: {
  token: "-" | "=" | " " | "_";
  symbol: string;
  label: string;
  shortLabel: string;
  disabled: boolean;
  wide?: boolean;
  onSelect: (suffix: string) => void;
}) {
  const accessibleLabel = `${label} (${token === " " ? "space" : token})`;
  return (
    <button
      type="button"
      aria-label={accessibleLabel}
      title={accessibleLabel}
      disabled={disabled}
      className={cn(
        "border-border bg-muted/60 text-foreground hover:bg-muted focus-visible:ring-ring/50 flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md border border-dashed shadow-xs transition-colors duration-150 outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-40 sm:h-16",
        wide && "col-span-2"
      )}
      onClick={() => onSelect(token)}
    >
      <span className="font-mono text-lg leading-none">{symbol}</span>
      <span className="text-[9px] leading-none sm:text-xs">{shortLabel}</span>
    </button>
  );
}

export function TilePicker({
  input,
  theme,
  tileColor,
  onSelect,
}: TilePickerProps) {
  const { t } = useTranslation();
  const lastTile = input.match(MODIFIABLE_TILE_AT_END)?.[0];
  const canMarkFuuro = Boolean(lastTile);
  const canMarkKakan = Boolean(lastTile && !lastTile.startsWith("0"));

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
                if (row.suit === "z" && number === 9) {
                  return (
                    <NotationButton
                      key="fuuro"
                      token="-"
                      symbol="−"
                      label={t("tilePicker.fuuro")}
                      shortLabel={t("tilePicker.fuuroShort")}
                      disabled={!canMarkFuuro}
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
                <NotationButton
                  token="="
                  symbol="="
                  label={t("tilePicker.kakan")}
                  shortLabel={t("tilePicker.kakanShort")}
                  disabled={!canMarkKakan}
                  onSelect={onSelect}
                />
              ) : (
                <TileButton
                  tile={`5${row.suit}*`}
                  label={`${t(row.labelKey)} ${t("tilePicker.redFive")} (5${row.suit}*)`}
                  theme={theme}
                  tileColor={tileColor}
                  onSelect={onSelect}
                />
              )}
            </div>
          </fieldset>
        ))}
        <fieldset
          aria-label={t("notation.dice")}
          className="min-w-0 border-0 p-0"
        >
          <div className="grid grid-cols-10 gap-0.5 sm:gap-2">
            {NUMBERS.slice(0, 6).map((number) => {
              const tile = `${number}.`;
              return (
                <TileButton
                  key={tile}
                  tile={tile}
                  label={`${t("notation.dice")} ${number} (${tile})`}
                  theme={theme}
                  tileColor={tileColor}
                  onSelect={onSelect}
                />
              );
            })}
            <NotationButton
              token=" "
              symbol="␣"
              label={t("notation.space")}
              shortLabel={t("notation.space")}
              disabled={!input}
              wide
              onSelect={onSelect}
            />
            <NotationButton
              token="_"
              symbol="_"
              label={t("notation.big-gap")}
              shortLabel={t("notation.big-gap")}
              disabled={!input}
              wide
              onSelect={onSelect}
            />
          </div>
        </fieldset>
      </div>
    </section>
  );
}
