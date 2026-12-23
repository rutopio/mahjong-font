import {
  CheckIcon,
  FileArrowDownIcon,
  GithubLogoIcon,
  ListIcon,
} from "@phosphor-icons/react";
import { ActionMenu } from "@rutopio/ui/action-menu";
import { Badge } from "@rutopio/ui/badge";
import { Button, buttonVariants } from "@rutopio/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@rutopio/ui/drawer";
import { LanguageToggle } from "@rutopio/ui/language-toggle";
import { HeaderNavigation, SiteHeader } from "@rutopio/ui/site-header";
import { useIsNarrowViewport } from "@rutopio/ui/use-is-narrow-viewport";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemeToggle } from "@/components/navigation/theme-toggle";
import { useLang } from "@/hooks/use-lang";
import { fontDownloads, GITHUB_REPO_URL, languages } from "@/lib/constants";
import { loadLanguage } from "@/lib/i18n";
import { type Locale, stripLocale, withLocale } from "@/lib/locale";

const TRAILING_SLASH_RE = /\/$/;

const FONT_VERSION = "v2.2";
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
  const isNarrowViewport = useIsNarrowViewport();
  const [downloadOpen, setDownloadOpen] = useState(false);

  const downloadFont = async (fileUrl: string) => {
    const filename = fileUrl.split("/").pop() || "mahjong-font.otf";
    try {
      const res = await fetch(fileUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleLanguageChange = async (value: string) => {
    // Keep the current page on screen until its translation is ready; if the
    // download fails, the page itself retries it.
    await loadLanguage(value as Locale).catch(() => {});
    await navigate({ to: withLocale(pathname, value as Locale) });
  };

  return (
    <SiteHeader
      className="bg-background font-heading"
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
      brand={
        <Link
          to={withLocale("/", language)}
          activeOptions={{ exact: true, includeSearch: false }}
          aria-label={t("ui.navHome")}
          className="focus-visible:outline-ring flex h-12 shrink-0 items-center rounded-md focus-visible:outline-2"
        >
          <span className="flex size-12 items-center justify-center">
            <svg
              aria-hidden="true"
              className="text-foreground size-8"
              fill="currentColor"
              viewBox="0 0 735 734"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M368,734c203,0,367-164,367-367s-164-367-367-367c-204,0-368,164-368,367s164,367,368,367ZM368,669c-167,0-298-139-298-302c0-165,133-302,298-302c162,0,297,135,297,302c0,162-131,302-297,302ZM368,530c91,0,165-71,165-160c0-91-73-162-165-162c-91,0-165,71-165,162c0,89,74,160,165,160Z" />
            </svg>
          </span>
        </Link>
      }
      navigation={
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
              id: "about",
              label: t("ui.navAbout"),
              href: withLocale("/about", language),
              active: isAbout,
            },
          ]}
          label={t("ui.navMenu")}
          title="Mahjong Font"
          menuIcon={<ListIcon aria-hidden="true" />}
          selectedIcon={<CheckIcon aria-hidden="true" />}
          renderLink={(item, props) => (
            <Link
              to={item.href}
              activeOptions={{ exact: true }}
              aria-current={props.ariaCurrent}
              onClick={props.onClick}
              className={props.className}
            >
              {props.children}
            </Link>
          )}
        />
      }
      actions={
        <>
          {isNarrowViewport ? (
            <Drawer open={downloadOpen} onOpenChange={setDownloadOpen}>
              <DrawerTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("ui.downloadFont")}
                  >
                    <FileArrowDownIcon aria-hidden="true" />
                  </Button>
                }
              />
              <DrawerContent>
                <DrawerHeader className="border-border border-b pb-4">
                  <DrawerTitle>{t("ui.downloadFont")}</DrawerTitle>
                </DrawerHeader>
                <div className="flex flex-col gap-1 px-4 pt-4 pb-6">
                  {fontDownloads.map((font) => (
                    <button
                      key={font.labelKey}
                      type="button"
                      className="text-foreground focus-visible:outline-ring flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 text-left text-base focus-visible:outline-2"
                      onClick={() => {
                        setDownloadOpen(false);
                        void downloadFont(font.url);
                      }}
                    >
                      {t(font.labelKey)}
                      <Badge variant="secondary">{FONT_VERSION}</Badge>
                    </button>
                  ))}
                </div>
              </DrawerContent>
            </Drawer>
          ) : (
            <ActionMenu
              label={t("ui.downloadFont")}
              trigger={<FileArrowDownIcon aria-hidden="true" />}
              items={fontDownloads.map((font) => ({
                id: font.labelKey,
                label: t(font.labelKey),
                trailing: <Badge variant="secondary">{FONT_VERSION}</Badge>,
                onSelect: () => downloadFont(font.url),
              }))}
            />
          )}

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={GITHUB_LABEL[language]}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <GithubLogoIcon className="size-4" aria-hidden="true" />
          </a>

          <LanguageToggle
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
          <ThemeToggle />
        </>
      }
    />
  );
}
