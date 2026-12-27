import {
  CaretDownIcon,
  CaretUpIcon,
  MinusIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  type allowedConditions,
  type Conditions,
  DEFAULT_CONDITIONS,
  type Rules,
  type SituationalYaku,
} from "@/lib/score";
import {
  isTileInPlay,
  MAX_COPIES,
  type Players,
  type TileKind,
  tileNotation,
} from "@/lib/score-hand";
import { cn } from "@/lib/utils";

const TILE_KINDS = Array.from({ length: 34 }, (_, kind) => kind);
/** One revealed at the start and one for each of up to four quads. */
const MAX_INDICATORS = 5;
const MAX_COUNTER = 99;
const WINDS = ["east", "south", "west", "north"] as const;
const RIICHI = ["none", "riichi", "double"] as const;
const RULES = [
  "openTanyao",
  "roundUpMangan",
  "countedYakuman",
  "doubleYakuman",
  "doubleWindFu",
  "tsumoLoss",
] as const satisfies readonly (keyof Rules)[];

/** Three players only. */
const THREE_PLAYER_RULES: ReadonlySet<keyof Rules> = new Set(["tsumoLoss"]);

/** These only move the ceilings. */
const LIMIT_RULES: ReadonlySet<keyof Rules> = new Set([
  "roundUpMangan",
  "countedYakuman",
]);

const focusClass =
  "focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]";
const stepClass = cn(
  "hover:bg-accent active:bg-foreground/10 phone:-my-2 phone:size-11 flex size-8 items-center justify-center rounded-md transition-colors active:duration-0 disabled:pointer-events-none disabled:opacity-40",
  focusClass
);

export interface TileStyle {
  theme: string;
  tileColor: string;
}

const cellClass = cn(
  "hover:bg-accent active:bg-foreground/10 flex size-full min-w-0 flex-col gap-0.5 px-4 py-2.5 text-left transition-colors focus-visible:ring-inset active:duration-0 disabled:pointer-events-none",
  focusClass
);

function CellContent({
  label,
  value,
  icon,
  disabled,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <>
      <span className="text-quiet w-full text-center text-sm font-medium text-pretty">
        {label}
      </span>
      <span
        className={cn(
          "relative mt-auto flex min-h-6 w-full items-center justify-center px-5 text-center text-base font-semibold",
          disabled && "text-muted-foreground/60 px-0"
        )}
      >
        <span className="min-w-0 wrap-anywhere">{value}</span>
        <span
          aria-hidden="true"
          className="text-muted-foreground absolute right-0 [&>svg]:size-3.5"
        >
          {icon}
        </span>
      </span>
    </>
  );
}

/** Its right and bottom lines are the grid's; the outermost ones are clipped. */
function Cell({ isWide, children }: { isWide?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "border-border relative min-w-0 border-r border-b",
        isWide && "col-span-full"
      )}
    >
      {children}
    </div>
  );
}

/** A few short choices, all shown, as one button: every press moves to the next. */
function ToggleCell({
  label,
  showLabel,
  options,
  selected,
  disabled,
  hint,
  onSelect,
}: {
  label: string;
  /** For choices that do not say by themselves what they are about. */
  showLabel?: boolean;
  options: readonly string[];
  selected: number;
  disabled?: boolean;
  /** Why it is disabled. */
  hint?: string;
  onSelect: (index: number) => void;
}) {
  // Four longer words read better as two pairs than as three and one.
  const isSquare =
    options.length === 4 && options.some((option) => option.length > 2);
  const name = `${label}: ${options[selected]}`;
  return (
    <Cell>
      <button
        type="button"
        aria-label={disabled && hint ? `${name} (${hint})` : name}
        title={disabled && hint ? hint : label}
        aria-disabled={disabled}
        className={cn(
          cellClass,
          "phone:min-h-14 min-h-17 items-center justify-center",
          disabled && "cursor-default hover:bg-transparent"
        )}
        onClick={() => {
          if (!disabled) onSelect((selected + 1) % options.length);
        }}
      >
        {showLabel && (
          <span className="text-quiet text-center text-sm font-medium text-pretty">
            {label}
          </span>
        )}
        <span
          className={cn(
            "md:not-short:gap-x-4 max-w-full items-center justify-center gap-x-2.5 gap-y-0.5 text-center text-base",
            isSquare
              ? "md:not-short:gap-x-2.5 grid grid-cols-2"
              : "flex flex-wrap"
          )}
        >
          {options.map((option, index) => (
            <span
              key={option}
              className={cn(
                "phone:py-1 grid min-w-0 wrap-anywhere transition-colors",
                index === selected ? "font-bold" : "font-normal",
                (index !== selected || disabled) && "text-quiet",
                disabled && "opacity-60"
              )}
            >
              <span className="[grid-area:1/1]">{option}</span>
              {/* Holds the bold width, so switching moves nothing. */}
              <span
                aria-hidden="true"
                className="invisible font-bold [grid-area:1/1]"
              >
                {option}
              </span>
            </span>
          ))}
        </span>
      </button>
    </Cell>
  );
}

/** More than two choices, kept in a popover. */
function PopoverCell({
  label,
  value,
  disabled,
  hint,
  isWide,
  children,
}: {
  label: string;
  value: ReactNode;
  disabled?: boolean;
  /** Why it is disabled. */
  hint?: string;
  isWide?: boolean;
  children: ReactNode;
}) {
  if (disabled) {
    return (
      <Cell isWide={isWide}>
        <div className={cn(cellClass, "hover:bg-transparent")} title={hint}>
          <CellContent label={label} value={value} disabled />
          {hint && <span className="sr-only">{hint}</span>}
        </div>
      </Cell>
    );
  }
  return (
    <Cell isWide={isWide}>
      <Popover>
        <PopoverTrigger className={cn(cellClass, "aria-expanded:bg-accent")}>
          <CellContent label={label} value={value} icon={<CaretDownIcon />} />
        </PopoverTrigger>
        <PopoverContent
          aria-label={label}
          className="max-h-(--available-height) w-auto max-w-(--available-width) overflow-y-auto overscroll-contain"
        >
          {children}
        </PopoverContent>
      </Popover>
    </Cell>
  );
}

interface CheckOption {
  key: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

function ChecksCell({
  label,
  value,
  options,
  isWide,
}: {
  label: string;
  value: string;
  options: CheckOption[];
  isWide?: boolean;
}) {
  return (
    <PopoverCell label={label} value={value} isWide={isWide}>
      <div className="flex flex-col">
        {options.map(({ key, ...option }) => (
          <Option key={key} {...option} />
        ))}
      </div>
    </PopoverCell>
  );
}

function Option({
  label,
  checked,
  disabled,
  onChange,
}: Omit<CheckOption, "key">) {
  const id = useId();
  return (
    <div className="phone:gap-3 md:not-short:py-1.5 flex items-center gap-2">
      <Checkbox
        id={id}
        checked={checked && !disabled}
        disabled={disabled}
        onCheckedChange={onChange}
      />
      <label
        htmlFor={id}
        className={cn(
          "phone:grow phone:py-2.5 text-base font-medium",
          disabled ? "text-muted-foreground/60" : "cursor-pointer"
        )}
      >
        {label}
      </label>
    </div>
  );
}

function CounterCell({
  label,
  value,
  max = MAX_COUNTER,
  onChange,
}: {
  label: string;
  value: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <Cell>
      <fieldset
        aria-label={label}
        className="flex size-full min-w-0 flex-col gap-0.5 px-4 py-2.5"
      >
        <span
          aria-hidden="true"
          className="text-quiet text-center text-sm font-medium text-pretty"
        >
          {label}
        </span>
        {/* The buttons are taller than the row, without making the cell so. */}
        <div className="mt-auto flex h-6 items-center justify-center gap-1 text-base font-semibold">
          <button
            type="button"
            aria-label={t("score.decrease")}
            disabled={value === 0}
            className={stepClass}
            onClick={() => onChange(value - 1)}
          >
            <MinusIcon aria-hidden="true" />
          </button>
          <output className="min-w-6 text-center">{value}</output>
          <button
            type="button"
            aria-label={t("score.increase")}
            disabled={value >= max}
            className={stepClass}
            onClick={() => onChange(value + 1)}
          >
            <PlusIcon aria-hidden="true" />
          </button>
        </div>
      </fieldset>
    </Cell>
  );
}

export function TileButton({
  kind,
  label,
  pressed,
  disabled,
  onClick,
  theme,
  tileColor,
}: TileStyle & {
  kind: TileKind;
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      title={label}
      className={cn(
        "hover:bg-accent active:bg-foreground/10 flex h-10 w-8 items-center justify-center rounded-md p-1 transition-colors active:duration-0 disabled:pointer-events-none disabled:opacity-40",
        pressed && "bg-accent ring-foreground ring-2 ring-inset",
        focusClass
      )}
      onClick={onClick}
    >
      <TileSvg
        text={tileNotation(kind)}
        theme={theme}
        tileColor={tileColor}
        className="flex size-full items-center justify-center [&>svg]:h-auto [&>svg]:max-h-full [&>svg]:w-auto [&>svg]:max-w-full"
      />
    </button>
  );
}

function IndicatorsCell({
  label,
  kinds,
  players,
  copies,
  disabled,
  reason,
  hint,
  onChange,
  ...style
}: TileStyle & {
  label: string;
  players: Players;
  kinds: TileKind[];
  /** How many of each tile are in use; null when there is no limit. */
  copies: number[] | null;
  disabled?: boolean;
  /** Why it is disabled, in the place of the tiles. */
  reason?: string;
  /** The same in full. */
  hint?: string;
  onChange: (kinds: TileKind[]) => void;
}) {
  const { t } = useTranslation();
  return (
    <PopoverCell
      label={label}
      disabled={disabled}
      hint={hint}
      value={
        disabled ? (
          <span className="text-muted-foreground font-normal text-balance">
            {reason}
          </span>
        ) : kinds.length === 0 ? (
          t("score.none")
        ) : (
          <TileSvg
            text={kinds.map(tileNotation).join("")}
            ariaLabel={kinds.map(tileNotation).join(" ")}
            className="[&>svg]:h-auto [&>svg]:max-h-6 [&>svg]:w-auto [&>svg]:max-w-full"
            {...style}
          />
        )
      }
    >
      <div className="flex flex-col gap-2">
        {/* Press a chosen tile to take it out again. */}
        <div className="border-border flex min-h-12 items-center gap-0.5 border-b pb-2">
          {kinds.length === 0 && (
            <span className="text-muted-foreground px-2 text-base">
              {t("score.none")}
            </span>
          )}
          {kinds.map((kind, index) => (
            <TileButton
              // biome-ignore lint/suspicious/noArrayIndexKey: the same tile can repeat
              key={index}
              kind={kind}
              label={t("score.removeTile", { tile: tileNotation(kind) })}
              onClick={() => onChange(kinds.filter((_, i) => i !== index))}
              {...style}
            />
          ))}
        </div>
        <div className="grid grid-cols-9 gap-0.5">
          {TILE_KINDS.map((kind) => (
            <TileButton
              key={kind}
              kind={kind}
              label={tileNotation(kind)}
              disabled={
                kinds.length >= MAX_INDICATORS ||
                !isTileInPlay(kind, players) ||
                (copies?.[kind] ?? 0) >= MAX_COPIES
              }
              onClick={() => onChange([...kinds, kind])}
              {...style}
            />
          ))}
        </div>
      </div>
    </PopoverCell>
  );
}

// Short panes keep the less used conditions behind a button, so that the yaku
// and fu stay readable. The variants are in globals.css.
const COMPACT_FOUR = {
  extra: "compact-four:hidden",
  toggle: "compact-four:contents",
};
const COMPACT_THREE = {
  extra: "compact-three:hidden",
  toggle: "compact-three:contents",
};

interface ScoreConditionsProps extends TileStyle {
  conditions: Conditions;
  onChange: (conditions: Conditions) => void;
  /** What the hand permits after a change; null without a valid hand. */
  allowedWith:
    | ((change: Partial<Conditions>) => ReturnType<typeof allowedConditions>)
    | null;
  /** How many of each tile the hand has. */
  handCopies: number[];
  /** Whether it has called tiles, valid or not. */
  isOpen: boolean;
  /** Whether short panes show the less used conditions too. */
  showsAll: boolean;
  onShowAllChange: (showsAll: boolean) => void;
  /** Phones: only what changes with every hand, and a button for the rest. */
  onMore?: () => void;
  /** Phones: everything, without that button. */
  isSheet?: boolean;
}

export function ScoreConditions({
  conditions,
  onChange,
  allowedWith,
  handCopies,
  isOpen,
  showsAll,
  onShowAllChange,
  onMore,
  isSheet,
  ...style
}: ScoreConditionsProps) {
  const { t } = useTranslation();
  const set = (change: Partial<Conditions>) =>
    onChange({ ...conditions, ...change });
  const allowed = allowedWith?.({});
  const { tsumo, seatWind, riichi } = conditions;
  const isDealer = seatWind === 0;
  const isThree = conditions.players === 3;
  const maxKita = allowed?.maxKita ?? 4;
  const canRiichi = !isOpen;
  const hasRiichi = canRiichi && riichi !== "none";
  const { noLimit, koizumi } = conditions.rules;
  const copies = koizumi ? null : [...handCopies];
  if (copies) {
    for (const kind of [
      ...conditions.doraIndicators,
      ...(hasRiichi ? conditions.uraIndicators : []),
    ]) {
      copies[kind] = (copies[kind] ?? 0) + 1;
    }
  }
  const winds = WINDS.map((wind) => t(`score.wind.${wind}`));
  // Everything is listed at once; picking one that needs another way of winning,
  // or another seat, changes that too.
  const situation = (
    key: "ippatsu" | "lastTile" | "rinshan" | "chankan" | "firstTurn",
    yaku: SituationalYaku,
    needs: Partial<Conditions> = {}
  ): CheckOption => ({
    key: yaku,
    label: t(`score.yaku.${yaku}`),
    checked:
      conditions[key] &&
      Boolean(allowed?.[key]) &&
      (needs.seatWind === undefined || needs.seatWind === seatWind),
    disabled: !allowedWith?.(needs)[key],
    onChange: (checked) =>
      set(checked ? { ...needs, [key]: true } : { [key]: false }),
  });
  const situations = [
    situation("ippatsu", "ippatsu"),
    situation("lastTile", tsumo ? "haitei" : "houtei"),
    situation("rinshan", "rinshan", { tsumo: true }),
    situation("chankan", "chankan", { tsumo: false }),
    situation("firstTurn", "tenhou", {
      tsumo: true,
      riichi: "none",
      seatWind: 0,
    }),
    situation("firstTurn", "chiihou", {
      tsumo: true,
      riichi: "none",
      seatWind: isDealer ? 1 : seatWind,
    }),
  ];
  const rules: CheckOption[] = RULES.filter(
    (rule) => isThree || !THREE_PLAYER_RULES.has(rule)
  ).map((rule) => ({
    key: rule,
    label: t(`score.rule.${rule}`),
    checked: conditions.rules[rule],
    disabled: noLimit && LIMIT_RULES.has(rule),
    onChange: (enabled) =>
      set({ rules: { ...conditions.rules, [rule]: enabled } }),
  }));
  const chosen = (options: CheckOption[]) =>
    options.filter((option) => option.checked && !option.disabled);

  const compact = isThree ? COMPACT_THREE : COMPACT_FOUR;
  const extraClass = cn("contents", !showsAll && compact.extra);
  const defaults = DEFAULT_CONDITIONS.rules;
  const changed = [
    noLimit && t(koizumi ? "score.koizumi" : "score.noLimit"),
    isThree && seatWind > 1 && `${t("score.seatWind")} ${winds[seatWind]}`,
    conditions.roundWind > 0 &&
      `${t("score.roundWind")} ${winds[conditions.roundWind]}`,
    conditions.honba > 0 && `${t("score.honba")} ${conditions.honba}`,
    conditions.riichiSticks > 0 &&
      `${t("score.riichiSticks")} ${conditions.riichiSticks}`,
    RULES.some((rule) => conditions.rules[rule] !== defaults[rule]) &&
      t("score.rules"),
  ].filter((label) => typeof label === "string");

  const everyHand = (
    <>
      <ToggleCell
        label={t("score.win")}
        options={[t("score.tsumo"), t("score.ron")]}
        selected={tsumo ? 0 : 1}
        onSelect={() => set({ tsumo: !tsumo })}
      />
      <ToggleCell
        label={t("score.seat")}
        options={[t("score.dealer"), t("score.nonDealer")]}
        selected={isDealer ? 0 : 1}
        onSelect={() => set({ seatWind: isDealer ? 1 : 0 })}
      />
      <ToggleCell
        label={t("score.yaku.riichi")}
        options={[
          t("score.none"),
          t("score.yaku.riichi"),
          t("score.doubleRiichi"),
        ]}
        selected={canRiichi ? RIICHI.indexOf(riichi) : 0}
        disabled={!canRiichi}
        hint={t("score.openNoRiichi")}
        onSelect={(index) => set({ riichi: RIICHI[index] ?? "none" })}
      />
    </>
  );

  if (onMore) {
    const others = [
      ...changed,
      ...chosen(situations).map((option) => option.label),
      conditions.doraIndicators.length > 0 && t("score.doraIndicators"),
      hasRiichi &&
        conditions.uraIndicators.length > 0 &&
        t("score.uraIndicators"),
    ].filter((label) => typeof label === "string");
    return (
      <section aria-label={t("score.conditions")} className="overflow-hidden">
        <div className="short:grid-cols-[1.1fr_0.9fr_1.8fr_1.4fr] short:**:[button]:px-1.5 -mr-px -mb-px grid grid-cols-2">
          {everyHand}
          <Cell>
            <button
              type="button"
              aria-haspopup="dialog"
              className={cn(cellClass, "min-h-14 justify-center")}
              onClick={onMore}
            >
              <CellContent
                label={t("score.moreConditions")}
                value={
                  <span className="line-clamp-1">
                    {others.join(" / ") || t("score.none")}
                  </span>
                }
                icon={<CaretUpIcon />}
              />
            </button>
          </Cell>
        </div>
      </section>
    );
  }

  return (
    <section aria-label={t("score.conditions")} className="overflow-hidden">
      <div className="@lg:not-short:grid-cols-4 -mr-px -mb-px grid grid-cols-2 @sm:grid-cols-3">
        <div className={extraClass}>
          <ToggleCell
            label={t("score.scoring")}
            options={[
              t("score.standard"),
              t("score.noLimit"),
              t("score.koizumi"),
            ]}
            selected={koizumi ? 2 : noLimit ? 1 : 0}
            onSelect={(mode) =>
              set({
                rules: {
                  ...conditions.rules,
                  noLimit: mode > 0,
                  koizumi: mode === 2,
                },
              })
            }
          />
        </div>
        {everyHand}
        <div className={extraClass}>
          {/* Games run east and south, with west as overtime; never north. */}
          <ToggleCell
            label={t("score.roundWind")}
            showLabel
            options={winds.slice(0, 3)}
            selected={conditions.roundWind}
            onSelect={(roundWind) => set({ roundWind })}
          />
        </div>
        <div className={cn("contents", isThree && extraClass)}>
          {/* East is the dealer's seat, so this and the dealer cell move together. */}
          <ToggleCell
            label={t("score.seatWind")}
            showLabel
            options={winds.slice(0, conditions.players)}
            selected={seatWind}
            onSelect={(wind) => set({ seatWind: wind })}
          />
        </div>
        <div className={extraClass}>
          <CounterCell
            label={t("score.honba")}
            value={conditions.honba}
            onChange={(honba) => set({ honba })}
          />
          <CounterCell
            label={t("score.riichiSticks")}
            value={conditions.riichiSticks}
            onChange={(riichiSticks) => set({ riichiSticks })}
          />
        </div>
        <ChecksCell
          label={t("score.situation")}
          value={
            chosen(situations)
              .map((option) => option.label)
              .join(" / ") || t("score.none")
          }
          options={situations}
        />
        <IndicatorsCell
          players={conditions.players}
          label={t("score.doraIndicators")}
          kinds={conditions.doraIndicators}
          copies={copies}
          onChange={(doraIndicators) => set({ doraIndicators })}
          {...style}
        />
        <IndicatorsCell
          players={conditions.players}
          label={t("score.uraIndicators")}
          kinds={conditions.uraIndicators}
          copies={copies}
          disabled={!hasRiichi}
          reason={t(canRiichi ? "score.needsRiichi" : "score.openHand")}
          hint={canRiichi ? undefined : t("score.openNoRiichi")}
          onChange={(uraIndicators) => set({ uraIndicators })}
          {...style}
        />
        {isThree && (
          <CounterCell
            label={t("score.yaku.kita")}
            value={Math.min(conditions.kita, maxKita)}
            max={maxKita}
            onChange={(kita) => set({ kita })}
          />
        )}
        <div className={extraClass}>
          {/* Alone in its row with the extra cell, whatever the column count. */}
          <ChecksCell
            label={t("score.rules")}
            isWide={isThree}
            value={
              isThree
                ? chosen(rules)
                    .map((option) => option.label)
                    .join(" / ") || t("score.none")
                : `${chosen(rules).length} / ${rules.length}`
            }
            options={rules}
          />
        </div>
        <div className={cn("hidden", !isSheet && compact.toggle)}>
          <Cell isWide={showsAll}>
            <button
              type="button"
              aria-expanded={showsAll}
              className={cn(
                cellClass,
                showsAll && "flex-row items-center justify-center py-1.5"
              )}
              onClick={() => onShowAllChange(!showsAll)}
            >
              {showsAll ? (
                <span className="flex items-center gap-2 text-base font-semibold">
                  {t("score.fewerConditions")}
                  <CaretUpIcon className="size-3.5" aria-hidden="true" />
                </span>
              ) : (
                <CellContent
                  label={t("score.moreConditions")}
                  // What is hidden must not change the points unnoticed.
                  value={changed.join(" / ") || (isThree ? "+6" : "+5")}
                  icon={<CaretDownIcon />}
                />
              )}
            </button>
          </Cell>
        </div>
      </div>
    </section>
  );
}
