import {
  CaretDownIcon,
  CaretUpIcon,
  MinusIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { type MouseEvent, type ReactNode, useId } from "react";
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
  "hover:bg-accent flex size-8 items-center justify-center rounded-md transition-colors disabled:pointer-events-none disabled:opacity-40",
  focusClass
);

export interface TileStyle {
  theme: string;
  tileColor: string;
}

const cellClass = cn(
  "hover:bg-accent flex size-full min-w-0 flex-col gap-0.5 px-4 py-2.5 text-left transition-colors focus-visible:ring-inset disabled:pointer-events-none",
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
      <span className="text-muted-foreground text-base font-medium text-pretty">
        {label}
      </span>
      <span
        className={cn(
          "mt-auto flex min-h-6 w-full items-center justify-between gap-2 text-base font-semibold",
          disabled && "text-muted-foreground/60"
        )}
      >
        <span className="min-w-0 wrap-anywhere">{value}</span>
        <span
          aria-hidden="true"
          className="text-muted-foreground shrink-0 [&>svg]:size-3.5"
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

/** The choice closest to the pointer, so that presses between two count too. */
function nearestChoice({ currentTarget, clientX, clientY }: MouseEvent) {
  const distances = Array.from(
    currentTarget.querySelectorAll("[data-choice]"),
    (choice) => {
      const { left, right, top, bottom } = choice.getBoundingClientRect();
      return Math.hypot(
        Math.max(left - clientX, 0, clientX - right),
        Math.max(top - clientY, 0, clientY - bottom)
      );
    }
  );
  return distances.indexOf(Math.min(...distances));
}

/**
 * A few short choices, all shown. A press switches between two; among more it
 * picks the closest, however often it repeats. The keyboard moves to the next.
 */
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
          "min-h-17 touch-manipulation items-center justify-center",
          disabled && "cursor-default hover:bg-transparent"
        )}
        onClick={(event) => {
          if (disabled) return;
          const isPointer = event.detail > 0;
          onSelect(
            isPointer && options.length > 2
              ? nearestChoice(event)
              : (selected + 1) % options.length
          );
        }}
      >
        {showLabel && (
          <span className="text-muted-foreground text-center text-base font-medium text-pretty">
            {label}
          </span>
        )}
        <span
          className={cn(
            "max-w-full items-center justify-center gap-x-2.5 gap-y-0.5 text-center text-base md:gap-x-4",
            isSquare ? "grid grid-cols-2 md:gap-x-2.5" : "flex flex-wrap"
          )}
        >
          {options.map((option, index) => (
            <span
              key={option}
              data-choice=""
              className={cn(
                "grid min-w-0 wrap-anywhere transition-colors max-md:py-1",
                index === selected ? "font-bold" : "font-normal",
                (index !== selected || disabled) && "text-neutral-500",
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
    <div className="flex items-center gap-2 max-md:gap-3 md:py-1.5">
      <Checkbox
        id={id}
        checked={checked && !disabled}
        disabled={disabled}
        onCheckedChange={onChange}
      />
      <label
        htmlFor={id}
        className={cn(
          "text-base font-medium max-md:grow max-md:py-2.5",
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
          className="text-muted-foreground text-base font-medium text-pretty"
        >
          {label}
        </span>
        <div className="mt-auto flex h-6 items-center justify-between gap-2 text-base font-semibold">
          <output className="tabular-nums">{value}</output>
          {/* Taller than the row, but without making the cell any taller. */}
          <div className="-mr-2 flex">
            <button
              type="button"
              aria-label={t("score.decrease")}
              disabled={value === 0}
              className={stepClass}
              onClick={() => onChange(value - 1)}
            >
              <MinusIcon aria-hidden="true" />
            </button>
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
        "hover:bg-accent flex h-10 w-8 items-center justify-center rounded-md p-1 transition-colors disabled:pointer-events-none disabled:opacity-40",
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
  onChange,
  ...style
}: TileStyle & {
  label: string;
  players: Players;
  kinds: TileKind[];
  /** How many of each tile are in use; null when there is no limit. */
  copies: number[] | null;
  disabled?: boolean;
  onChange: (kinds: TileKind[]) => void;
}) {
  const { t } = useTranslation();
  const isEmpty = kinds.length === 0 || disabled;
  return (
    <PopoverCell
      label={label}
      disabled={disabled}
      value={
        isEmpty ? (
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
  /** Whether short panes show the less used conditions too. */
  showsAll: boolean;
  onShowAllChange: (showsAll: boolean) => void;
}

export function ScoreConditions({
  conditions,
  onChange,
  allowedWith,
  handCopies,
  showsAll,
  onShowAllChange,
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
  const canRiichi = allowed?.riichi ?? true;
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

  return (
    <section aria-label={t("score.conditions")} className="overflow-hidden">
      <div className="-mr-px -mb-px grid grid-cols-2 @sm:grid-cols-3 @lg:grid-cols-4">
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
        <ToggleCell
          label={t("score.win")}
          options={[t("score.ron"), t("score.tsumo")]}
          selected={tsumo ? 1 : 0}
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
          {/* Games run east and south, with west as overtime; never north. */}
          <ToggleCell
            label={t("score.roundWind")}
            showLabel
            options={winds.slice(0, 3)}
            selected={conditions.roundWind}
            onSelect={(roundWind) => set({ roundWind })}
          />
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
        <div className={cn("hidden", compact.toggle)}>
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
