import { Badge } from "@rutopio/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@rutopio/ui/table";
import type { TFunction } from "i18next";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { TileSvg } from "@/components/mahjong/tile-svg";
import type { NotationItem } from "@/lib/constants";
import { notationExamples, notationItems } from "@/lib/constants";
import { expandMahjongNotation, splitNotation } from "@/lib/mahjong-notation";
import { cn } from "@/lib/utils";

/** Marks where the badges go in a translated sentence. */
const SLOT = "\u0000";

function NotationBadge({ children }: { children: React.ReactNode }) {
  return (
    <Badge variant="outline" className="h-6 text-base">
      {children}
    </Badge>
  );
}

function NotationContent({ item, t }: { item: NotationItem; t: TFunction }) {
  switch (item.type) {
    case "range":
      return (
        <>
          <NotationBadge>{item.start}</NotationBadge> ~{" "}
          <NotationBadge>{item.end}</NotationBadge>
          {item.suffix}
        </>
      );
    case "badges":
      return (
        <>
          {t(item.descriptionKey)}{" "}
          {item.badges.map((badge) => (
            <span key={badge}>
              <NotationBadge>{badge}</NotationBadge>{" "}
            </span>
          ))}
        </>
      );
    case "badges-wrapped": {
      const [before, after] = t(item.descriptionKey, { tiles: SLOT }).split(
        SLOT
      );
      return (
        <>
          {before}
          {item.badges.map((badge, index) => (
            <span key={badge}>
              {index > 0 && " "}
              <NotationBadge>{badge}</NotationBadge>
            </span>
          ))}
          {after}
        </>
      );
    }
    case "description":
      return <>{t(item.descriptionKey)}</>;
  }
}

export function Notations({ theme }: { theme: string }) {
  const { t } = useTranslation();
  return (
    <div className="divide-border @container flex flex-col divide-y [&_:is(td,th):first-child]:pl-4 [&_:is(td,th):last-child]:pr-4">
      <div>
        <div className="@lg:not-short:block hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("notation.tileName")}</TableHead>
                <TableHead>{t("notation.notation")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notationItems.map((item) => (
                <TableRow key={item.titleKey}>
                  <TableCell className="font-semibold">
                    {t(item.titleKey)}
                  </TableCell>
                  <TableCell className="text-pretty wrap-break-word whitespace-normal">
                    <NotationContent item={item} t={t} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="@lg:not-short:hidden block">
          {notationItems.map((item, index) => (
            <div
              key={item.titleKey}
              className={cn(
                "space-y-2 p-4",
                index < notationItems.length - 1 && "border-b"
              )}
            >
              <div className="text-base font-semibold text-pretty">
                {t(item.titleKey)}
              </div>
              <div
                className={cn(
                  "text-base text-pretty",
                  item.titleKey === "notation.aka-dora" && "break-words"
                )}
              >
                <NotationContent item={item} t={t} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <Table className="table-fixed">
          <colgroup>
            <col className="w-[27%]" />
            <col className="w-[34%]" />
            <col />
          </colgroup>
          <TableHeader className="sr-only">
            <TableRow>
              <TableHead>{t("notation.combination")}</TableHead>
              <TableHead>{t("notation.notation")}</TableHead>
              <TableHead>{t("notation.display")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {notationExamples.map((example) => (
              <TableRow key={example.notation}>
                <TableCell className="font-semibold text-pretty wrap-break-word hyphens-auto whitespace-normal">
                  {t(example.combination)}
                </TableCell>
                <TableCell className="font-mono whitespace-normal">
                  {/* Lines only break between tiles. */}
                  {splitNotation(example.notation).map(({ text, start }) => (
                    <Fragment key={start}>
                      <span className={cn(text.trim() && "whitespace-nowrap")}>
                        {text}
                      </span>
                      <wbr />
                    </Fragment>
                  ))}
                </TableCell>
                <TableCell>
                  <TileSvg
                    text={expandMahjongNotation(example.notation)}
                    theme={theme}
                    className={cn(
                      "[&>svg]:h-auto [&>svg]:w-auto [&>svg]:max-w-full",
                      example.combination === "notation.dice-examples"
                        ? "[&>svg]:max-h-8"
                        : "[&>svg]:max-h-12"
                    )}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
