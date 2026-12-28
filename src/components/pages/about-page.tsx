import { Article, ArticleSection } from "@rutopio/ui/article";
import { GithubMarkIcon } from "@rutopio/ui/github-mark-icon";
import { PageIntro } from "@rutopio/ui/page-intro";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArticleHeading } from "@/components/article/article-heading";
import { TableOfContents } from "@/components/article/table-of-contents";
import { ApiPageActions } from "@/components/navigation/api-page-actions";
import { useLang } from "@/hooks/use-lang";
import { GITHUB_REPO_URL } from "@/lib/constants";
import { withLocale } from "@/lib/locale";

const linkClass =
  "break-words text-primary underline decoration-[0.5px] underline-offset-4 transition-[color,text-decoration-thickness] duration-150 hover:decoration-[1px]";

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
          <p>
            <Link to={withLocale("/font", lang)} className={linkClass}>
              {t("about.fontLink")}
            </Link>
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
          { id: "license", label: t("about.licenseHeading"), depth: 2 },
        ]}
      />
      <ApiPageActions label={t("about.actionsLabel")} />
    </div>
  );
}
