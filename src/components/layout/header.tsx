import {
  ArrowUpRightIcon,
  CheckIcon,
  FileArrowDownIcon,
  GithubLogoIcon,
  ListIcon,
} from "@phosphor-icons/react";
import { ActionMenu } from "@rutopio/ui/action-menu";
import { Badge } from "@rutopio/ui/badge";
import { buttonVariants } from "@rutopio/ui/button";
import { LanguageToggle } from "@rutopio/ui/language-toggle";
import { HeaderNavigation, SiteHeader } from "@rutopio/ui/site-header";
import { useIsNarrowViewport } from "@rutopio/ui/use-is-narrow-viewport";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useLang } from "@/hooks/use-lang";
import {
  FONT_VERSION,
  fontDownloads,
  GITHUB_REPO_URL,
  languages,
} from "@/lib/constants";
import { loadLanguage } from "@/lib/i18n";
import { type Locale, stripLocale, withLocale } from "@/lib/locale";
import { textActionClass } from "@/lib/text-action";
import { cn } from "@/lib/utils";

const TRAILING_SLASH_RE = /\/$/;

/** The font menu, which sits among the page links on wide screens. */
const DOWNLOAD_ID = "download";
const GITHUB_ID = "github";
const GITHUB_LABEL: Record<Locale, string> = {
  ja: "GitHub リポジトリ（新しいタブで開く）",
  en: "GitHub repository (opens in a new tab)",
  "zh-TW": "GitHub 原始碼（在新分頁開啟）",
  "zh-CN": "GitHub 源代码（在新标签页打开）",
  ko: "GitHub 저장소 (새 탭에서 열기)",
  fr: "Dépôt GitHub (ouvre un nouvel onglet)",
  de: "GitHub-Repository (öffnet neuen Tab)",
  es: "Repositorio GitHub (abre en nueva pestaña)",
  pt: "Repositório GitHub (abre num novo separador)",
  nl: "GitHub-repository (opent in nieuw tabblad)",
  id: "Repositori GitHub (buka di tab baru)",
  vi: "Kho GitHub (mở trong tab mới)",
};

// Slim bar in the top page margin; the shared header's own top space is removed.
const barClass =
  "font-heading border-border relative z-20 h-12 phone:[&>nav_button]:min-h-11 phone:[&>nav_button]:min-w-11 shrink-0 md:not-short:h-14 border-b px-2 md:not-short:border-b-0 [&>nav]:h-full [&>nav]:pt-0 sm:[&>nav]:pt-0";

const drawerItemClass =
  "text-foreground focus-visible:outline-ring flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-base focus-visible:outline-2";

/** GitHub serves release files as attachments, so the page stays open. */
function downloadFont(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.click();
}

export function Header() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });
  const language = useLang();
  const currentPage =
    stripLocale(pathname).replace(TRAILING_SLASH_RE, "") || "/";
  const isHome = currentPage === "/";
  const isApi = currentPage === "/api";
  const isAbout = currentPage === "/about";
  const isMudazumo = currentPage === "/mudazumo";
  const isNarrowViewport = useIsNarrowViewport();
  // The generator has buttons of its own in its place.
  const pageTitle =
    (isApi && t("ui.navImageApi")) ||
    (isAbout && t("ui.navAbout")) ||
    (isMudazumo && t("ui.navMudazumo"));

  const handleLanguageChange = async (value: string) => {
    // Keep the current page on screen until its translation is ready; if the
    // download fails, the page itself retries it.
    await loadLanguage(value as Locale).catch(() => {});
    // Only the language changes: keep the hand, the scroll position and history.
    await navigate({
      to: withLocale(pathname, value as Locale),
      search: true,
      hash: true,
      replace: true,
      resetScroll: false,
      hashScrollIntoView: false,
    });
  };

  return (
    <SiteHeader
      className={cn(
        barClass,
        // The generator puts its own buttons at the right end.
        isHome && "phone:[&>nav]:justify-start phone:[&>nav]:gap-0"
      )}
      label={
        (
          {
            ja: "メインナビゲーション",
            en: "Main navigation",
            "zh-TW": "主要導覽",
            "zh-CN": "主要导航",
            ko: "메인 내비게이션",
            fr: "Navigation principale",
            de: "Hauptnavigation",
            es: "Navegación principal",
            pt: "Navegação principal",
            nl: "Hoofdnavigatie",
            id: "Navigasi utama",
            vi: "Điều hướng chính",
          } satisfies Record<Locale, string>
        )[language]
      }
      brand={null}
      navigation={
        <>
          <HeaderNavigation
            items={[
              {
                id: "home",
                label: t("ui.navHome"),
                href: withLocale("/", language),
                active: isHome,
              },
              {
                id: "api",
                label: t("ui.navImageApi"),
                href: withLocale("/api", language),
                active: isApi,
              },
              {
                id: "mudazumo",
                label: t("ui.navMudazumo"),
                href: withLocale("/mudazumo", language),
                active: isMudazumo,
              },
              {
                id: "about",
                label: t("ui.navAbout"),
                href: withLocale("/about", language),
                active: isAbout,
              },
              {
                id: DOWNLOAD_ID,
                label: t("ui.downloadFont"),
                href: "",
                active: false,
              },
              {
                id: GITHUB_ID,
                label: "GitHub",
                href: GITHUB_REPO_URL,
                active: false,
              },
            ]}
            label={t("ui.navMenu")}
            title="Mahjong Font"
            menuIcon={<ListIcon aria-hidden="true" />}
            selectedIcon={<CheckIcon aria-hidden="true" />}
            renderLink={(item, props) => {
              if (item.id === DOWNLOAD_ID) {
                // Only the drawer passes onClick; it lists the fonts right away.
                const { onClick: closeDrawer } = props;
                return closeDrawer ? (
                  <section
                    aria-label={item.label}
                    className="border-border mt-3 flex flex-col gap-1 border-t pt-4"
                  >
                    <h3 className="text-muted-foreground px-3 pb-1 text-base">
                      {item.label}
                    </h3>
                    {fontDownloads.map((font) => (
                      <button
                        key={font.labelKey}
                        type="button"
                        className={drawerItemClass}
                        onClick={() => {
                          closeDrawer();
                          downloadFont(font.url);
                        }}
                      >
                        <FileArrowDownIcon
                          className="size-5"
                          aria-hidden="true"
                        />
                        <span className="flex-1">{t(font.labelKey)}</span>
                        <Badge variant="secondary">v{FONT_VERSION}</Badge>
                      </button>
                    ))}
                  </section>
                ) : (
                  <ActionMenu
                    align="start"
                    label={t("ui.downloadFont")}
                    trigger={t("ui.downloadFont")}
                    triggerClassName={textActionClass}
                    items={fontDownloads.map((font) => ({
                      id: font.labelKey,
                      label: t(font.labelKey),
                      trailing: (
                        <Badge variant="secondary">v{FONT_VERSION}</Badge>
                      ),
                      onSelect: () => downloadFont(font.url),
                    }))}
                  />
                );
              }
              if (item.id === GITHUB_ID) {
                return props.onClick ? (
                  <div className="border-border mt-3 border-t pt-4">
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={GITHUB_LABEL[language]}
                      className={drawerItemClass}
                      onClick={props.onClick}
                    >
                      <GithubLogoIcon className="size-5" aria-hidden="true" />
                      <span className="flex-1">{item.label}</span>
                      <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <a
                    // Lets the sliding highlight replace the button's own hover color.
                    data-slot="button"
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={GITHUB_LABEL[language]}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "icon" }),
                      textActionClass,
                      // No room beside the other pages; About links there too.
                      "max-lg:hidden"
                    )}
                  >
                    {item.label}
                  </a>
                );
              }
              return (
                <Link
                  to={item.href}
                  activeOptions={{ exact: true }}
                  aria-current={props.ariaCurrent}
                  onClick={props.onClick}
                  className={cn(
                    props.className,
                    // Translucent, so the sliding highlight still shows on the current page.
                    "md:not-short:aria-[current=page]:bg-foreground/6 md:not-short:h-9 md:not-short:px-3 md:not-short:text-base md:short:max-[52rem]:px-2!"
                  )}
                >
                  {props.children}
                </Link>
              );
            }}
          />
          {pageTitle && (
            <span
              aria-hidden="true"
              className="truncate text-base font-semibold md:hidden"
            >
              {pageTitle}
            </span>
          )}
        </>
      }
      actions={
        <LanguageToggle
          // As much space around the icon as around the text buttons.
          className={
            isNarrowViewport ? undefined : "h-9 w-11 rounded-lg [&_svg]:size-5"
          }
          label={t("ui.language")}
          current={language}
          options={languages.map((lang) => ({
            value: lang.value as Locale,
            label: lang.label,
            htmlLang: lang.value,
          }))}
          isNarrowViewport={isNarrowViewport}
          onChange={(value) => handleLanguageChange(value)}
        />
      }
    />
  );
}
