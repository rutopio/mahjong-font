import { Article, ArticleSection } from "@rutopio/ui/article";
import { PageIntro } from "@rutopio/ui/page-intro";
import { ClientOnly, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArticleHeading } from "@/components/article/article-heading";
import { TableOfContents } from "@/components/article/table-of-contents";
import { TileSvg } from "@/components/mahjong/tile-svg";
import { ApiPageActions } from "@/components/navigation/api-page-actions";
import { useLang } from "@/hooks/use-lang";
import { withLocale } from "@/lib/locale";
import {
  MUDAZUMO_GROUPS,
  type MudazumoHand,
  mudazumoScoreParam,
} from "@/lib/mudazumo-hands";
import { DEFAULT_CONDITIONS } from "@/lib/score";
import { hasCalls } from "@/lib/score-hand";
import { arrangeInput, scoreInput } from "@/lib/score-input";
import { buildScoreSheet } from "@/lib/score-sheet";
import { decodeScore } from "@/lib/score-url";
import { decodeFromQuery, encodePageQuery } from "@/lib/url-state";

const linkClass =
  "break-words text-primary underline decoration-[0.5px] underline-offset-4 transition-[color,text-decoration-thickness] duration-150 hover:decoration-[1px]";

const SOURCES = [
  {
    label: "ムダヅモ無き改革 – Wikipedia（日本語）",
    href: "https://ja.wikipedia.org/wiki/%E3%83%A0%E3%83%80%E3%83%85%E3%83%A2%E7%84%A1%E3%81%8D%E6%94%B9%E9%9D%A9",
  },
  {
    label: "Mudazumo Naki Kaikaku – Wikipedia (English)",
    href: "https://en.wikipedia.org/wiki/Mudazumo_Naki_Kaikaku",
  },
  {
    label: "ムダヅモ無き改革 – マンガペディア",
    href: "https://mangapedia.com/%E3%83%A0%E3%83%80%E3%83%85%E3%83%A2%E7%84%A1%E3%81%8D%E6%94%B9%E9%9D%A9-a83qf0qq9",
  },
  {
    label: "新麻雀徒然草第13回 – ネマタ",
    href: "https://note.com/nemata3939/n/ne9fd8f6f8725",
  },
];

/** Japanese names mean something to readers of kanji only. */
const readsKanji = (lang: string) => ["ja", "zh-TW", "zh-CN"].includes(lang);

const { theme, tileColor } = decodeFromQuery("");

function Hand({ hand }: { hand: MudazumoHand }) {
  const { t, i18n } = useTranslation();
  const lang = useLang();
  const param = mudazumoScoreParam(hand);
  const { settings, players } = decodeScore(
    param,
    hand.tiles,
    DEFAULT_CONDITIONS.rules
  );
  const { outcome } = scoreInput(hand.tiles, settings);
  if (!outcome?.score) return null;

  const text = arrangeInput(hand.tiles, settings);
  const sheet = buildScoreSheet(
    outcome.score,
    { text, closed: !hasCalls(hand.tiles), deposits: 0, players },
    t,
    i18n.language
  );
  const total =
    hand.points && new Intl.NumberFormat(i18n.language).format(hand.points);
  const points = total
    ? t("score.points", { points: total, value: total })
    : sheet.points;
  const query = encodePageQuery({ input: hand.tiles, theme, tileColor }, param);
  const player = readsKanji(lang) ? hand.player.ja : hand.player.en;

  return (
    <li className="border-border flex max-w-none! flex-col gap-3 border-t py-6 first:border-t-0">
      <div>
        <h3
          id={hand.id}
          className="scroll-mt-6 text-base font-bold text-pretty"
          lang="ja"
        >
          {hand.name}
        </h3>
        <p className="text-quiet text-base">
          {lang === "ja" ? player : `${hand.english} · ${player}`}
        </p>
      </div>
      {/* The outlines are too heavy for the prerendered page. */}
      <div className="flex h-9 items-center sm:h-12">
        <ClientOnly>
          <TileSvg
            text={text}
            theme={theme}
            tileColor={tileColor}
            ariaLabel={hand.tiles}
            className="w-full [&>svg]:h-auto [&>svg]:max-h-9 [&>svg]:w-auto [&>svg]:max-w-full sm:[&>svg]:max-h-12"
          />
        </ClientOnly>
      </div>
      <div className="text-base tabular-nums">
        <p>
          <strong className="wrap-anywhere">{points}</strong>{" "}
          <span className="text-quiet">{sheet.summary[0]}</span>
        </p>
        <p className="text-quiet text-pretty">
          {sheet.tables[0]?.items
            .map(({ label, value }) => `${label} ${value}`)
            .join(" · ")}
        </p>
      </div>
      {hand.note && (
        <p className="text-pretty">{t(`mudazumo.notes.${hand.id}`)}</p>
      )}
      <p>
        <Link
          to={withLocale("/", lang)}
          search={Object.fromEntries(new URLSearchParams(query))}
          className={linkClass}
          aria-label={`${t("mudazumo.open")}: ${hand.name}`}
        >
          {t("mudazumo.open")}
        </Link>
      </p>
    </li>
  );
}

export function MudazumoPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const usesJapaneseNames = readsKanji(lang);

  return (
    <div className="relative flex flex-auto flex-col">
      <Article className="py-6 sm:py-12">
        <header className="flex flex-col gap-6">
          <PageIntro title={t("mudazumo.title")} />
          <p className="text-pretty">{t("mudazumo.intro")}</p>
          <p className="text-pretty">{t("mudazumo.tilesNote")}</p>
        </header>

        {MUDAZUMO_GROUPS.map(({ id, hands }) => (
          <ArticleSection
            key={id}
            heading={
              <ArticleHeading id={id}>
                {t(`mudazumo.groups.${id}`)}
              </ArticleHeading>
            }
          >
            <ul className="flex list-none flex-col p-0">
              {hands.map((hand) => (
                <Hand key={hand.id} hand={hand} />
              ))}
            </ul>
          </ArticleSection>
        ))}

        <ArticleSection
          heading={
            <ArticleHeading id="sources">
              {t("mudazumo.sourcesHeading")}
            </ArticleHeading>
          }
        >
          <ul className="flex flex-col gap-2">
            {SOURCES.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-quiet text-pretty">{t("mudazumo.disclaimer")}</p>
        </ArticleSection>
      </Article>
      <TableOfContents
        items={[
          ...MUDAZUMO_GROUPS.flatMap(({ id, hands }) => [
            { id, label: t(`mudazumo.groups.${id}`), depth: 2 as const },
            ...hands.map((hand) => ({
              id: hand.id,
              label: usesJapaneseNames ? hand.name : hand.english,
              depth: 3 as const,
              lang: usesJapaneseNames ? "ja" : "en",
            })),
          ]),
          { id: "sources", label: t("mudazumo.sourcesHeading"), depth: 2 },
        ]}
      />
      <ApiPageActions label={t("mudazumo.actionsLabel")} />
    </div>
  );
}
