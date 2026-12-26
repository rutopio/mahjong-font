import { BackspaceIcon, KeyReturnIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import type { Players } from "@/lib/score-hand";
import { cn } from "@/lib/utils";

const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const MODIFIABLE_TILE_AT_END = /(?:0[mpsz]|[1-9][mps]|[1-7]z|5[mps]\*)$/i;
// On phones the six rows share the height of the pane.
// Cells have no border: the 1px gaps of the table show through as its lines.
const CELL_CLASS =
  "bg-background hover:bg-accent active:bg-foreground/10 *:transition-transform *:duration-150 *:ease-out active:*:scale-[0.96] active:duration-0 focus-visible:ring-ring/50 flex h-[clamp(2.5rem,(100cqh-6px)/6,3.75rem)] min-w-0 items-center justify-center transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-inset md:h-16";
const CONTROL_CELL_CLASS = cn(
  CELL_CLASS,
  "text-foreground disabled:bg-background flex-col gap-1.5 disabled:cursor-not-allowed disabled:*:opacity-40 max-md:gap-1"
);
const ROW_CLASS = "grid w-full grid-cols-10 gap-px";
const CONTROL_LABEL_CLASS =
  "text-center text-[11px] leading-tight wrap-anywhere lg:max-xl:text-xs xl:text-sm";
const ROWS = [
  { labelKey: "tilePicker.honors", suit: "z", count: 7 },
  { labelKey: "tilePicker.characters", suit: "m", count: 9 },
  { labelKey: "tilePicker.bamboo", suit: "s", count: 9 },
  { labelKey: "tilePicker.dots", suit: "p", count: 9 },
] as const;

interface TilePickerProps {
  players: Players;
  input: string;
  cursorStart: number;
  cursorEnd: number;
  theme: string;
  tileColor: string;
  /** Tiles, as in "1m", of which all four are in use. */
  usedUp: ReadonlySet<string>;
  onSelect: (tile: string) => void;
  onRemoveLast: () => void;
  onNewLine: () => void;
}

function TileButton({
  tile,
  label,
  theme,
  tileColor,
  disabled,
  isUsedUp,
  onSelect,
}: Pick<TilePickerProps, "theme" | "tileColor" | "onSelect"> & {
  tile: string;
  label: string;
  disabled?: boolean;
  isUsedUp?: boolean;
}) {
  const { t } = useTranslation();
  const hint = t("tilePicker.usedUp");
  return (
    <button
      type="button"
      aria-label={isUsedUp ? `${label} (${hint})` : label}
      title={isUsedUp ? `${tile}: ${hint}` : tile}
      disabled={disabled || isUsedUp}
      className={cn(
        CELL_CLASS,
        "disabled:bg-background p-0.5 disabled:cursor-not-allowed disabled:*:opacity-20 md:p-1.5"
      )}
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
  onSelect,
}: {
  token: "-" | "=" | " " | "_";
  symbol: string;
  label: string;
  shortLabel: string;
  disabled: boolean;
  onSelect: (suffix: string) => void;
}) {
  const description = `${label} (${token === " " ? "space" : token})`;
  return (
    <button
      type="button"
      title={description}
      disabled={disabled}
      className={CONTROL_CELL_CLASS}
      onClick={() => onSelect(token)}
    >
      <span aria-hidden="true" className="font-mono text-lg leading-none">
        {symbol}
      </span>
      <span className={CONTROL_LABEL_CLASS}>{shortLabel}</span>
    </button>
  );
}

function ActionButton({
  icon,
  label,
  shortLabel,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  shortLabel: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      className={CONTROL_CELL_CLASS}
      onClick={onClick}
    >
      {icon}
      <span className={CONTROL_LABEL_CLASS}>{shortLabel}</span>
    </button>
  );
}

export function TilePicker({
  players,
  input,
  cursorStart,
  cursorEnd,
  theme,
  tileColor,
  usedUp,
  onSelect,
  onRemoveLast,
  onNewLine,
}: TilePickerProps) {
  const { t } = useTranslation();
  const lastTile = input
    .slice(0, cursorStart)
    .match(MODIFIABLE_TILE_AT_END)?.[0];
  // Three-player games are played without 2m to 8m.
  const lacksMiddleCharacters = players === 3;
  const canMarkFuuro = Boolean(lastTile);
  const canMarkKakan = Boolean(lastTile && !lastTile.startsWith("0"));

  const fuuroButton = (
    <NotationButton
      token="-"
      symbol="−"
      label={t("tilePicker.fuuro")}
      shortLabel={t("tilePicker.fuuroShort")}
      disabled={!canMarkFuuro}
      onSelect={onSelect}
    />
  );
  const kakanButton = (
    <NotationButton
      token="="
      symbol="="
      label={t("tilePicker.kakan")}
      shortLabel={t("tilePicker.kakanShort")}
      disabled={!canMarkKakan}
      onSelect={onSelect}
    />
  );
  const editControls = (
    <>
      <NotationButton
        token=" "
        symbol="␣"
        label={t("notation.space")}
        shortLabel={t("notation.space")}
        disabled={!input}
        onSelect={onSelect}
      />
      <NotationButton
        token="_"
        symbol="_"
        label={t("notation.big-gap")}
        shortLabel={t("notation.big-gap")}
        disabled={!input}
        onSelect={onSelect}
      />
      <ActionButton
        icon={<BackspaceIcon className="size-5" aria-hidden="true" />}
        label={t("tilePicker.removeLast")}
        shortLabel={t("tilePicker.removeLastShort")}
        disabled={cursorStart === 0 && cursorEnd === 0}
        onClick={onRemoveLast}
      />
      <ActionButton
        icon={<KeyReturnIcon className="size-5" aria-hidden="true" />}
        label={t("tilePicker.newLine")}
        shortLabel={t("tilePicker.newLine")}
        disabled={!input}
        onClick={onNewLine}
      />
    </>
  );

  return (
    <section aria-label={t("tilePicker.title")} className="flex w-full">
      {/* Its full height from the start, as the rows arrive one by one. */}
      <div className="border-border bg-hairline flex w-full flex-col gap-px md:min-h-[calc(20rem+6px)] md:overflow-hidden md:rounded-md md:border md:shadow-xs">
        {ROWS.map((row) => (
          <fieldset
            key={row.suit}
            aria-label={t(row.labelKey)}
            className="min-w-0 border-0 p-0"
          >
            <div
              className={cn(
                ROW_CLASS,
                row.suit === "z" && "max-md:grid-cols-8"
              )}
            >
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
                    <div key="fuuro" className="contents max-md:hidden">
                      {fuuroButton}
                    </div>
                  );
                }
                if (number > row.count) {
                  return (
                    <span
                      key={number}
                      aria-hidden="true"
                      className="bg-background"
                    />
                  );
                }
                const tile = `${number}${row.suit}`;
                const isMissing =
                  lacksMiddleCharacters &&
                  row.suit === "m" &&
                  number > 1 &&
                  number < 9;
                return (
                  <TileButton
                    key={tile}
                    tile={tile}
                    label={`${t(row.labelKey)} ${number} (${tile})`}
                    disabled={isMissing}
                    isUsedUp={usedUp.has(tile)}
                    theme={theme}
                    tileColor={tileColor}
                    onSelect={onSelect}
                  />
                );
              })}
              {row.suit === "z" ? (
                <div className="contents max-md:hidden">{kakanButton}</div>
              ) : (
                <TileButton
                  tile={`5${row.suit}*`}
                  label={`${t(row.labelKey)} ${t("tilePicker.redFive")} (5${row.suit}*)`}
                  disabled={lacksMiddleCharacters && row.suit === "m"}
                  isUsedUp={usedUp.has(`5${row.suit}`)}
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
          <div className={cn(ROW_CLASS, "max-md:grid-cols-6")}>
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
            <div className="contents max-md:hidden">{editControls}</div>
          </div>
        </fieldset>
        {/* Phones keep every editing key in one row that stays in reach. */}
        <div className="bg-hairline sticky bottom-0 md:hidden">
          <div className="grid w-full grid-cols-6 gap-px">
            {fuuroButton}
            {kakanButton}
            {editControls}
          </div>
        </div>
      </div>
    </section>
  );
}
