import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { Popover } from "@rutopio/ui/popover";
import { type ReactNode, useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { TileSvg } from "@/components/mahjong/tile-svg";
import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { allowedConditions, Conditions, Rules } from "@/lib/score";
import { type TileKind, tileNotation } from "@/lib/score-hand";
import { cn } from "@/lib/utils";

const TILE_KINDS = Array.from({ length: 34 }, (_, kind) => kind);
/** One revealed at the start and one for each of up to four quads. */
const MAX_INDICATORS = 5;
const MAX_COUNTER = 99;
const WINDS = ["east", "south", "west", "north"] as const;
const RULES = [
  "openTanyao",
  "roundUpMangan",
  "countedYakuman",
  "doubleYakuman",
  "doubleWindFu",
] as const satisfies readonly (keyof Rules)[];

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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset
      aria-label={label}
      className="flex min-w-0 flex-col gap-1.5 px-4 py-2.5 @lg:flex-row @lg:items-center @lg:gap-4"
    >
      <span
        aria-hidden="true"
        className="text-muted-foreground shrink-0 text-base font-medium @lg:w-32"
      >
        {label}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {children}
      </div>
    </fieldset>
  );
}

function Option({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-2 py-1 pr-2">
      <Checkbox
        id={id}
        checked={checked && !disabled}
        disabled={disabled}
        onCheckedChange={onChange}
      />
      <label
        htmlFor={id}
        className={cn(
          "text-base font-medium",
          disabled ? "text-muted-foreground/60" : "cursor-pointer"
        )}
      >
        {label}
      </label>
    </div>
  );
}

function Counter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="border-input bg-background inline-flex h-9 items-center rounded-lg border">
      <button
        type="button"
        aria-label={`${label}: ${t("score.decrease")}`}
        disabled={value === 0}
        className={stepClass}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon aria-hidden="true" />
      </button>
      <output className="min-w-8 text-center font-semibold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        aria-label={`${label}: ${t("score.increase")}`}
        disabled={value === MAX_COUNTER}
        className={stepClass}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon aria-hidden="true" />
      </button>
    </div>
  );
}

export function TileButton({
  kind,
  label,
  pressed,
  onClick,
  theme,
  tileColor,
}: TileStyle & {
  kind: TileKind;
  label: string;
  pressed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        "hover:bg-accent flex h-10 w-8 items-center justify-center rounded-md p-1 transition-colors",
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

function Indicators({
  label,
  kinds,
  onChange,
  ...style
}: TileStyle & {
  label: string;
  kinds: TileKind[];
  onChange: (kinds: TileKind[]) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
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
      {kinds.length < MAX_INDICATORS && (
        <Popover
          open={open}
          onOpenChange={setOpen}
          label={label}
          unstyledTrigger
          triggerClassName={cn(
            "border-input bg-background hover:bg-accent inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-base font-semibold transition-colors",
            focusClass
          )}
          trigger={
            <>
              <PlusIcon aria-hidden="true" />
              {t("score.addTile")}
            </>
          }
        >
          <div className="grid grid-cols-9 gap-0.5">
            {TILE_KINDS.map((kind) => (
              <TileButton
                key={kind}
                kind={kind}
                label={tileNotation(kind)}
                onClick={() => {
                  onChange([...kinds, kind]);
                  setOpen(false);
                }}
                {...style}
              />
            ))}
          </div>
        </Popover>
      )}
    </>
  );
}

interface ScoreConditionsProps extends TileStyle {
  conditions: Conditions;
  onChange: (conditions: Conditions) => void;
  /** Which conditions the current hand permits; null without a valid hand. */
  allowed: ReturnType<typeof allowedConditions> | null;
}

export function ScoreConditions({
  conditions,
  onChange,
  allowed,
  ...style
}: ScoreConditionsProps) {
  const { t } = useTranslation();
  const set = (change: Partial<Conditions>) =>
    onChange({ ...conditions, ...change });
  const { tsumo, seatWind, riichi } = conditions;
  const isDealer = seatWind === 0;
  const canRiichi = allowed?.riichi ?? true;
  const hasRiichi = canRiichi && riichi !== "none";
  const windOptions = WINDS.map((wind, index) => ({
    value: String(index),
    label: t(`score.wind.${wind}`),
  }));

  return (
    <section
      aria-label={t("score.conditions")}
      className="divide-border divide-y"
    >
      <Field label={t("score.scoring")}>
        <SegmentedControl
          aria-label={t("score.scoring")}
          options={[
            { value: "standard", label: t("score.standard") },
            { value: "noLimit", label: t("score.noLimit") },
          ]}
          value={conditions.rules.noLimit ? "noLimit" : "standard"}
          onValueChange={(value) =>
            set({
              rules: { ...conditions.rules, noLimit: value === "noLimit" },
            })
          }
        />
      </Field>

      <Field label={t("score.win")}>
        <SegmentedControl
          aria-label={t("score.win")}
          options={[
            { value: "ron", label: t("score.ron") },
            { value: "tsumo", label: t("score.tsumo") },
          ]}
          value={tsumo ? "tsumo" : "ron"}
          onValueChange={(value) => set({ tsumo: value === "tsumo" })}
        />
      </Field>

      <Field label={t("score.roundWind")}>
        <SegmentedControl
          aria-label={t("score.roundWind")}
          options={windOptions}
          itemClassName="px-2 @lg:px-3"
          value={String(conditions.roundWind)}
          onValueChange={(value) => set({ roundWind: Number(value) })}
        />
      </Field>

      <Field label={t("score.seat")}>
        <SegmentedControl
          aria-label={t("score.seat")}
          options={[
            { value: "dealer", label: t("score.dealer") },
            { value: "nonDealer", label: t("score.nonDealer") },
          ]}
          value={isDealer ? "dealer" : "nonDealer"}
          onValueChange={(value) =>
            set({ seatWind: value === "dealer" ? 0 : seatWind || 1 })
          }
        />
        {/* The dealer always sits east. */}
        {!isDealer && (
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden="true"
              className="text-muted-foreground text-base font-medium"
            >
              {t("score.seatWind")}
            </span>
            <SegmentedControl
              aria-label={t("score.seatWind")}
              options={windOptions.slice(1)}
              itemClassName="px-2 @lg:px-3"
              value={String(seatWind)}
              onValueChange={(value) => set({ seatWind: Number(value) })}
            />
          </div>
        )}
      </Field>

      <Field label={t("score.honba")}>
        <Counter
          label={t("score.honba")}
          value={conditions.honba}
          onChange={(honba) => set({ honba })}
        />
      </Field>

      <Field label={t("score.riichiSticks")}>
        <Counter
          label={t("score.riichiSticks")}
          value={conditions.riichiSticks}
          onChange={(riichiSticks) => set({ riichiSticks })}
        />
      </Field>

      <Field label={t("score.yaku.riichi")}>
        {canRiichi ? (
          <SegmentedControl
            aria-label={t("score.yaku.riichi")}
            options={[
              { value: "none", label: t("score.none") },
              { value: "riichi", label: t("score.yaku.riichi") },
              { value: "double", label: t("score.doubleRiichi") },
            ]}
            value={riichi}
            onValueChange={(value) => set({ riichi: value })}
          />
        ) : (
          <span className="text-muted-foreground text-base">
            {t("score.openNoRiichi")}
          </span>
        )}
      </Field>

      <Field label={t("score.situation")}>
        <Option
          label={t("score.yaku.ippatsu")}
          checked={conditions.ippatsu}
          disabled={!allowed?.ippatsu}
          onChange={(ippatsu) => set({ ippatsu })}
        />
        <Option
          label={t(tsumo ? "score.yaku.haitei" : "score.yaku.houtei")}
          checked={conditions.lastTile}
          disabled={!allowed?.lastTile}
          onChange={(lastTile) => set({ lastTile })}
        />
        {tsumo ? (
          <>
            <Option
              label={t("score.yaku.rinshan")}
              checked={conditions.rinshan}
              disabled={!allowed?.rinshan}
              onChange={(rinshan) => set({ rinshan })}
            />
            <Option
              label={t(isDealer ? "score.yaku.tenhou" : "score.yaku.chiihou")}
              checked={conditions.firstTurn}
              disabled={!allowed?.firstTurn}
              onChange={(firstTurn) => set({ firstTurn })}
            />
          </>
        ) : (
          <Option
            label={t("score.yaku.chankan")}
            checked={conditions.chankan}
            disabled={!allowed?.chankan}
            onChange={(chankan) => set({ chankan })}
          />
        )}
      </Field>

      <Field label={t("score.doraIndicators")}>
        <Indicators
          label={t("score.doraIndicators")}
          kinds={conditions.doraIndicators}
          onChange={(doraIndicators) => set({ doraIndicators })}
          {...style}
        />
      </Field>
      {hasRiichi && (
        <Field label={t("score.uraIndicators")}>
          <Indicators
            label={t("score.uraIndicators")}
            kinds={conditions.uraIndicators}
            onChange={(uraIndicators) => set({ uraIndicators })}
            {...style}
          />
        </Field>
      )}

      <Field label={t("score.rules")}>
        {RULES.map((rule) => (
          <Option
            key={rule}
            label={t(`score.rule.${rule}`)}
            checked={conditions.rules[rule]}
            disabled={conditions.rules.noLimit && LIMIT_RULES.has(rule)}
            onChange={(enabled) =>
              set({ rules: { ...conditions.rules, [rule]: enabled } })
            }
          />
        ))}
      </Field>
    </section>
  );
}
