import {
  ArrowUpRightIcon,
  CheckIcon,
  GithubLogoIcon,
  ListIcon,
} from "@phosphor-icons/react";
import { buttonVariants } from "@rutopio/ui/button";
import { HeaderNavigation, SiteHeader } from "@rutopio/ui/site-header";
import { useIsNarrowViewport } from "@rutopio/ui/use-is-narrow-viewport";
import { Link, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LanguageMenu } from "@/components/navigation/language-menu";
import { MenuSoundButton } from "@/components/navigation/sound-button";
import { useLang } from "@/hooks/use-lang";
import { GITHUB_REPO_URL } from "@/lib/constants";
import { type Locale, stripLocale, withLocale } from "@/lib/locale";
import { textActionClass } from "@/lib/text-action";
import { cn } from "@/lib/utils";

const TRAILING_SLASH_RE = /\/$/;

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
  "font-heading border-border relative z-20 h-12 phone:[&>nav_button]:min-h-11 phone:[&>nav_button]:min-w-11 phone:[&>nav_button_svg]:size-5! shrink-0 md:not-short:h-margin border-b px-2 md:not-short:border-b-0 [&>nav]:h-full [&>nav]:pt-0 sm:[&>nav]:pt-0";

const drawerItemClass =
  "text-foreground focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px] flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-base";

export function Header() {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (l) => l.pathname });
  const language = useLang();
  const currentPage =
    stripLocale(pathname).replace(TRAILING_SLASH_RE, "") || "/";
  const isHome = currentPage === "/";
  const isApi = currentPage === "/api";
  const isFont = currentPage === "/font";
  const isAbout = currentPage === "/about";
  const isMudazumo = currentPage === "/mudazumo";
  const isNarrowViewport = useIsNarrowViewport();
  // The generator has buttons of its own in its place.
  const pageTitle =
    (isApi && t("ui.navImageApi")) ||
    (isFont && t("ui.navFont")) ||
    (isAbout && t("ui.navAbout")) ||
    (isMudazumo && t("ui.navMudazumo"));

  return (
    <SiteHeader
      className={cn(
        barClass,
        // The language sits in the square where the margins meet, opposite the
        // logo. The whole group moves, as its hover background is placed in it.
        "md:not-short:[&_.base-site-header-actions]:fixed md:not-short:[&_.base-site-header-actions]:top-2.5 md:not-short:[&_.base-site-header-actions]:right-1.5",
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
                id: "font",
                label: t("ui.navFont"),
                href: withLocale("/font", language),
                active: isFont,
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
                id: GITHUB_ID,
                label: "GitHub",
                href: GITHUB_REPO_URL,
                active: false,
              },
            ]}
            label={t("ui.navMenu")}
            title={t("ui.toolTitle")}
            menuIcon={<ListIcon aria-hidden="true" />}
            selectedIcon={<CheckIcon aria-hidden="true" />}
            renderLink={(item, props) => {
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
                    <MenuSoundButton className={drawerItemClass} />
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
                    <ArrowUpRightIcon aria-hidden="true" />
                  </a>
                );
              }
              return (
                <Link
                  to={item.href}
                  activeOptions={{ exact: true }}
                  aria-current={props.ariaCurrent}
                  onClick={(event) => {
                    props.onClick?.();
                    // The generator is open already, and its address has the hand.
                    const isPlain = !(
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey
                    );
                    if (item.id === "home" && isHome && isPlain)
                      event.preventDefault();
                  }}
                  className={cn(
                    props.className,
                    // Translucent, so the sliding highlight still shows on the current page.
                    "focus-visible:ring-ring/50 md:not-short:aria-[current=page]:bg-selected md:not-short:h-9 md:not-short:px-3 md:not-short:text-base md:short:max-[52rem]:px-2! focus-visible:ring-[3px] focus-visible:outline-none"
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
        <div className="flex items-center">
          <LanguageMenu
            className={cn(
              // As much space around the icon as around the text buttons.
              !isNarrowViewport && "h-9 w-11 rounded-lg [&_svg]:size-5!",
              // The generator has it among its own buttons there.
              isHome && "phone:hidden"
            )}
          />
        </div>
      }
    />
  );
}
