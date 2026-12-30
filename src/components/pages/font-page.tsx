import { Article, ArticleSection } from "@rutopio/ui/article";
import { Badge } from "@rutopio/ui/badge";
import { PageIntro } from "@rutopio/ui/page-intro";
import { ClientOnly } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArticleHeading } from "@/components/article/article-heading";
import { CodeBlock } from "@/components/article/code-block";
import { TableOfContents } from "@/components/article/table-of-contents";
import { Swatch } from "@/components/mahjong/swatch";
import { TileSvg } from "@/components/mahjong/tile-svg";
import { ApiPageActions } from "@/components/navigation/api-page-actions";
import {
  FONT_VERSION,
  fontDownloads,
  GITHUB_REPO_URL,
  PRESET_COLORS,
} from "@/lib/constants";
import { expandMahjongNotation } from "@/lib/mahjong-notation";
import { cn } from "@/lib/utils";

const linkClass =
  "break-words text-primary underline decoration-[0.5px] underline-offset-4 transition-[color,text-decoration-thickness] duration-150 hover:decoration-[1px]";

/** With a red five, which one of the fonts marks. */
const SAMPLE_TILES = "1m2m3m4p5p*6p7s8s9s1z1z";
/** Red fives cannot be written in a group. */
const SAMPLE_NOTATION = "123m456p789s11z";
/** Any color that is not built in. */
const CUSTOM_COLOR = "#2d7d46";

const EMBED_CODE = `@font-face {
  font-family: "Riichi Mahjong";
  src: url("Riichi-Mahjong-Colorful.woff2") format("woff2");
}

.tiles {
  font-family: "Riichi Mahjong";
}`;

const HTML_CODE = `<p class="tiles">${SAMPLE_NOTATION}</p>`;

const paletteCode = (index: number) => `@font-palette-values --tiles {
  font-family: "Riichi Mahjong";
  base-palette: ${index};
}

.tiles {
  font-palette: --tiles;
}`;

// Entry 3 of every palette is the main color of the tiles.
const CUSTOM_CODE = `@font-palette-values --tiles {
  font-family: "Riichi Mahjong";
  override-colors: 3 ${CUSTOM_COLOR};
}`;

function Tiles({
  text = expandMahjongNotation(SAMPLE_NOTATION),
  theme = "colorful",
  color,
}: {
  text?: string;
  theme?: string;
  color?: string;
}) {
  return (
    // The outlines are too heavy for the prerendered page.
    <div className="flex h-10 items-center sm:h-12">
      <ClientOnly>
        <TileSvg
          text={text}
          theme={theme}
          tileColor={color}
          ariaLabel={text}
          className="w-full [&>svg]:h-auto [&>svg]:max-h-10 [&>svg]:w-auto [&>svg]:max-w-full sm:[&>svg]:max-h-12"
        />
      </ClientOnly>
    </div>
  );
}

const Code = ({ children }: { children: ReactNode }) => (
  <CodeBlock>
    <span className="whitespace-pre-wrap">{children}</span>
  </CodeBlock>
);

export function FontPage() {
  const { t } = useTranslation();
  const [palette, setPalette] = useState(0);

  return (
    <div className="relative flex flex-auto flex-col">
      <Article className="py-6 sm:py-12">
        <header className="flex flex-col gap-6">
          <PageIntro title={t("font.title")} />
          <p className="text-pretty">{t("font.intro")}</p>
        </header>

        <ArticleSection
          heading={
            <ArticleHeading id="downloads">
              {t("font.downloadsHeading")}
            </ArticleHeading>
          }
        >
          <p className="text-pretty">{t("font.downloadsNote")}</p>
          <ul className="border-border divide-border flex flex-col divide-y border-y">
            {fontDownloads.map((font) => (
              <li
                key={font.labelKey}
                className="flex max-w-none! flex-col gap-3 py-5"
              >
                <h3 className="flex flex-wrap items-center gap-2 text-base font-bold">
                  {t(font.labelKey)}
                  <Badge variant="secondary" className="text-sm">
                    v{FONT_VERSION}
                  </Badge>
                </h3>
                <Tiles text={SAMPLE_TILES} theme={font.theme} />
                <p className="flex gap-4">
                  {["otf", "woff2"].map((extension) => (
                    <a
                      key={extension}
                      href={`${font.url}.${extension}`}
                      aria-label={`${t(font.labelKey)} .${extension}`}
                      className={linkClass}
                    >
                      .{extension}
                    </a>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="use">{t("font.useHeading")}</ArticleHeading>
          }
        >
          <p className="text-pretty">{t("font.use")}</p>
          <Code>{SAMPLE_NOTATION}</Code>
          <Tiles />
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="web">{t("font.webHeading")}</ArticleHeading>
          }
        >
          <p className="text-pretty">{t("font.web")}</p>
          <Code>{EMBED_CODE}</Code>
          <Code>{HTML_CODE}</Code>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="colors">
              {t("font.colorsHeading")}
            </ArticleHeading>
          }
        >
          <p className="text-pretty">{t("font.colors")}</p>
          <fieldset
            aria-label={t("font.colorsHeading")}
            className="-mx-1.5 flex flex-wrap gap-1"
          >
            {PRESET_COLORS.map((color, index) => (
              <button
                key={color}
                type="button"
                aria-pressed={index === palette}
                className={cn(
                  "hover:bg-accent focus-visible:ring-ring/50 flex h-11 items-center gap-1.5 rounded-md px-2 font-mono text-base tabular-nums transition-colors outline-none focus-visible:ring-[3px] sm:h-9",
                  index === palette && "bg-foreground/6 font-semibold"
                )}
                onClick={() => setPalette(index)}
              >
                <span aria-hidden="true" className="flex size-6 rounded-md">
                  <Swatch color={color} />
                </span>
                {index}
              </button>
            ))}
          </fieldset>
          <Tiles color={PRESET_COLORS[palette]} />
          <Code>{paletteCode(palette)}</Code>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="custom-color">
              {t("font.customHeading")}
            </ArticleHeading>
          }
        >
          <p className="text-pretty">{t("font.custom")}</p>
          <Tiles color={CUSTOM_COLOR} />
          <Code>{CUSTOM_CODE}</Code>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="license">
              {t("font.licenseHeading")}
            </ArticleHeading>
          }
        >
          <p>
            <a
              href={`${GITHUB_REPO_URL}/blob/HEAD/LICENSE-FONT`}
              className={linkClass}
              target="_blank"
              rel="noopener noreferrer"
            >
              SIL Open Font License 1.1
            </a>
          </p>
        </ArticleSection>
      </Article>
      <TableOfContents
        items={[
          { id: "downloads", label: t("font.downloadsHeading"), depth: 2 },
          { id: "use", label: t("font.useHeading"), depth: 2 },
          { id: "web", label: t("font.webHeading"), depth: 2 },
          { id: "colors", label: t("font.colorsHeading"), depth: 2 },
          { id: "custom-color", label: t("font.customHeading"), depth: 2 },
          { id: "license", label: t("font.licenseHeading"), depth: 2 },
        ]}
      />
      <ApiPageActions label={t("font.actionsLabel")} />
    </div>
  );
}
