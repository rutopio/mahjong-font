import { Article, ArticleSection } from "@rutopio/ui/article";
import { GithubMarkIcon } from "@rutopio/ui/github-mark-icon";
import { PageIntro } from "@rutopio/ui/page-intro";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArticleHeading } from "@/components/article/article-heading";
import { CodeBlock } from "@/components/article/code-block";
import { TableOfContents } from "@/components/article/table-of-contents";
import { Swatch } from "@/components/mahjong/swatch";
import { ApiPageActions } from "@/components/navigation/api-page-actions";
import { useLang } from "@/hooks/use-lang";
import { fontDownloads, GITHUB_REPO_URL, PRESET_COLORS } from "@/lib/constants";
import { withLocale } from "@/lib/locale";

const linkClass =
  "break-words text-primary underline decoration-[0.5px] underline-offset-4 transition-[color,text-decoration-thickness] duration-150 hover:decoration-[1px]";

const PALETTE_CSS = `@font-face {
  font-family: "Riichi Mahjong";
  src: url("Riichi-Mahjong-Colorful.otf");
}

@font-palette-values --blue {
  font-family: "Riichi Mahjong";
  base-palette: 1;
}

.tiles {
  font-family: "Riichi Mahjong";
  font-palette: --blue;
}`;

export function AboutPage() {
  const { t } = useTranslation();
  const lang = useLang();

  return (
    <div className="relative flex flex-auto flex-col">
      <Article className="py-6 sm:py-12">
        <header className="flex flex-col gap-6">
          <PageIntro title={t("about.title")} />
          <p className="text-pretty">{t("about.intro")}</p>
          <p className="text-pretty">{t("about.features")}</p>
          <p className="text-pretty">{t("about.scoring")}</p>
          <p className="text-pretty">
            {t("about.apiPrefix")}
            <Link to={withLocale("/api", lang)} className={linkClass}>
              {t("about.apiLink")}
            </Link>
            {t("about.apiSuffix")}
          </p>
        </header>

        <ArticleSection
          heading={
            <ArticleHeading id="source-code">
              {t("about.sourceHeading")}
            </ArticleHeading>
          }
        >
          <p className="text-pretty">
            <a
              href={GITHUB_REPO_URL}
              className={`${linkClass} whitespace-nowrap`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span
                aria-hidden="true"
                className="text-primary mr-1 inline-block h-4 w-4 align-[-0.125em] [&>svg]:size-full"
              >
                <GithubMarkIcon />
              </span>
              rutopio/mahjong-font
            </a>
          </p>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="downloads">
              {t("about.downloadsHeading")}
            </ArticleHeading>
          }
        >
          <ul className="ml-6 flex list-disc flex-col gap-1">
            {fontDownloads.map((font) => (
              <li key={font.url}>
                <a href={font.url} className={linkClass}>
                  {t(font.labelKey)} (.otf)
                </a>
              </li>
            ))}
          </ul>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="font-colors">
              {t("about.fontColorsHeading")}
            </ArticleHeading>
          }
        >
          <p className="text-pretty">{t("about.fontColors")}</p>
          <ol
            start={0}
            className="flex flex-wrap gap-x-4 gap-y-2 font-mono tabular-nums"
          >
            {PRESET_COLORS.map((color, index) => (
              <li key={color} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="flex size-6 rounded-md">
                  <Swatch color={color} />
                </span>
                {index}
              </li>
            ))}
          </ol>
          <CodeBlock>
            <span className="whitespace-pre-wrap">{PALETTE_CSS}</span>
          </CodeBlock>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="license">
              {t("about.licenseHeading")}
            </ArticleHeading>
          }
        >
          <ul className="ml-6 flex list-disc flex-col gap-1">
            <li>
              <a
                href={`${GITHUB_REPO_URL}/blob/HEAD/LICENSE-FONT`}
                className={linkClass}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("about.fontLicense")}
              </a>
            </li>
            <li>
              <a
                href={`${GITHUB_REPO_URL}/blob/HEAD/LICENSE`}
                className={linkClass}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("about.codeLicense")}
              </a>
            </li>
          </ul>
        </ArticleSection>
      </Article>
      <TableOfContents
        items={[
          { id: "source-code", label: t("about.sourceHeading"), depth: 2 },
          { id: "downloads", label: t("about.downloadsHeading"), depth: 2 },
          { id: "font-colors", label: t("about.fontColorsHeading"), depth: 2 },
          { id: "license", label: t("about.licenseHeading"), depth: 2 },
        ]}
      />
      <ApiPageActions label={t("about.actionsLabel")} />
    </div>
  );
}
