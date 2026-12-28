import { cn } from "@/lib/utils";

// Adapted from PanelUI's Rolling Number, https://panelui.dev. Unlike the
// original it takes bigints, wraps long numbers and copies as plain text.

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

interface Piece {
  key: string;
  /** A digit to roll to, or `null` for a character that is just written. */
  digit: number | null;
  text: string;
}

/**
 * Splits a formatted number into digits and the characters around them. Digits
 * are keyed from the right, so 99 to 100 adds a column and rolls the others.
 */
function piecesOf(parts: Intl.NumberFormatPart[]): Piece[] {
  let whole = parts.reduce(
    (count, { type, value }) =>
      type === "integer" ? count + value.length : count,
    0
  );
  return parts.flatMap(({ type, value }, index): Piece[] => {
    if (type !== "integer") {
      const key = type === "group" ? `g${whole}` : `${type}${index}`;
      return [{ key, digit: null, text: value }];
    }
    return Array.from(value, (text) => {
      whole -= 1;
      return { key: `i${whole}`, digit: Number(text), text };
    });
  });
}

interface RollingNumberProps {
  /** A whole number. */
  value: number | bigint;
  locale: string;
  className?: string;
}

/** A number whose digits roll to their new values. */
export function RollingNumber({
  value,
  locale,
  className,
}: RollingNumberProps) {
  const parts = new Intl.NumberFormat(locale).formatToParts(value);
  return (
    <span
      className={cn(
        // A little less than the line, which the other baseline would stretch.
        "relative inline-flex max-w-full flex-wrap items-baseline font-mono leading-[calc(1lh-2px)]",
        className
      )}
    >
      {/* What screen readers and the clipboard get. */}
      <span className="sr-only">
        {parts.map((part) => part.value).join("")}
      </span>
      {piecesOf(parts).map(({ key, digit, text }) =>
        digit === null ? (
          // Separators as wide as a digit would pull the number apart.
          <span key={key} aria-hidden="true" className="font-sans select-none">
            {text}
          </span>
        ) : (
          <span
            key={key}
            aria-hidden="true"
            className="relative inline-block select-none"
          >
            {/* Gives the column its width, height and baseline. */}
            <span className="invisible">0</span>
            <span className="absolute inset-0 overflow-hidden">
              <span
                className="absolute inset-x-0 top-0 block h-[1000%] transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
                style={{ transform: `translateY(${-digit * 10}%)` }}
              >
                {DIGITS.map((each) => (
                  <span key={each} className="block h-[10%] text-center">
                    {each}
                  </span>
                ))}
              </span>
            </span>
          </span>
        )
      )}
    </span>
  );
}
