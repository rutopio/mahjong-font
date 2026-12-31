import { BreakpointIndicator } from "@rutopio/ui/breakpoint-indicator";
import { PageTransition } from "@rutopio/ui/page-transition";
import { ScrollArea } from "@rutopio/ui/scroll-area";
import { Toaster } from "@rutopio/ui/sonner";
import { createRootRoute, Outlet, useLocation } from "@tanstack/react-router";
import { lazy, Suspense, use, useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import "@/styles/globals.css";

import { AppSounds } from "@/components/layout/app-sounds";
import { CornerLogo } from "@/components/layout/corner-logo";
import { Frame } from "@/components/layout/frame";
import { Header } from "@/components/layout/header";
import { NotFound } from "@/components/layout/not-found";
import { CornerSoundButton } from "@/components/navigation/sound-button";
import { useLang } from "@/hooks/use-lang";
import i18n, { isLanguageLoaded, loadLanguage } from "@/lib/i18n";
import { stripLocale } from "@/lib/locale";
import { MAIN_SCROLL_ID } from "@/lib/main-scroll";
import { cn } from "@/lib/utils";
import { I18nProvider } from "@/providers/i18n-provider";
import { RootError } from "@/routes/-root-error";

const TanStackRouterDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-router-devtools").then((m) => ({
        default: m.TanStackRouterDevtools,
      }))
    )
  : (_: { toggleButtonProps: { style: React.CSSProperties } }) => null;

const SKIP_LABEL = {
  ja: "メインコンテンツへ移動",
  en: "Skip to main content",
  "zh-TW": "跳到主要內容",
  "zh-CN": "跳到主要内容",
  ko: "본문으로 건너뛰기",
  fr: "Aller au contenu principal",
  de: "Zum Hauptinhalt springen",
  es: "Ir al contenido principal",
  pt: "Ir para o conteúdo principal",
  nl: "Ga naar hoofdinhoud",
  id: "Langsung ke konten utama",
  vi: "Chuyển đến nội dung chính",
} as const;

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

// The first render needs the language right away. Later changes wait for the
// commit, since they update mounted components, but still land before paint.
function useLangSync() {
  const lang = useLang();
  if (!isLanguageLoaded(lang)) use(loadLanguage(lang));
  useState(() => {
    if (i18n.language !== lang) void i18n.changeLanguage(lang);
  });
  useLayoutEffect(() => {
    if (i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [lang]);
  return lang;
}

/** Path without its language prefix. */
function currentPage({ pathname }: { pathname: string }) {
  return stripLocale(pathname).replace(/(.)\/$/, "$1");
}

// The first page replaces identical prerendered markup, so it must not fade in.
// Classes match PageTransition.
function StaticPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full w-full min-w-0 flex-auto flex-col">
      {children}
    </div>
  );
}

// Query, hash and language updates retain page state and do not restart the
// entrance animation.
function AnimatedOutlet({ animate }: { animate: boolean }) {
  const page = useLocation({ select: currentPage });
  const Page = animate ? PageTransition : StaticPage;
  const isHome = page === "/";
  return (
    <Page key={page}>
      <div
        className={
          isHome
            ? "flex min-h-0 w-full min-w-0 flex-1 flex-col"
            : // Text keeps a readable measure; tables and code use the full width.
              "phone:pb-16 mx-auto flex w-full max-w-2xl min-w-0 flex-auto flex-col [&_.base-article_:is(p,li)]:max-w-[34rem] [&_h1]:text-2xl [&_h1]:leading-snug [&_h1]:tracking-tight [&_h2]:text-lg"
        }
      >
        <Outlet />
      </div>
    </Page>
  );
}

function Toasts() {
  const { t } = useTranslation();
  return (
    <Toaster
      theme="light"
      expand={false}
      closeButton
      position="top-center"
      toastOptions={{ closeButtonAriaLabel: t("ui.close") }}
    />
  );
}

function RootComponent() {
  const lang = useLangSync();
  const page = useLocation({ select: currentPage });
  const isHome = page === "/";
  const [entryPage, setEntryPage] = useState<string | null>(page);
  if (entryPage !== null && entryPage !== page) setEntryPage(null);
  return (
    <I18nProvider>
      <div className="bg-frame md:not-short:px-margin md:not-short:pb-margin relative flex h-dvh flex-col">
        <a
          href="#main-content"
          className="focus:bg-background focus:ring-ring/50 sr-only outline-none focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:px-3 focus:py-2 focus:ring-[3px]"
        >
          {SKIP_LABEL[lang]}
        </a>
        <Frame />
        <CornerLogo />
        <CornerSoundButton />
        <Header />
        <ScrollArea
          id={MAIN_SCROLL_ID}
          className={cn(
            "bg-background w-full min-w-0 flex-1",
            isHome && "[&>[data-slot=scroll-area-scrollbar]]:hidden"
          )}
          overscrollContain
          // The generator fills the panel and scrolls its panes on their own.
          fill={isHome}
          viewportClassName={cn(
            "[&>*]:flex [&>*]:flex-col",
            isHome ? "overflow-visible!" : "[&>*]:min-h-full [&>*]:px-6"
          )}
        >
          <main
            id="main-content"
            tabIndex={-1}
            className={cn(
              "flex min-w-0 justify-center outline-none",
              isHome ? "min-h-0 flex-1" : "flex-[1_0_auto]"
            )}
          >
            <AnimatedOutlet animate={entryPage !== page} />
          </main>
        </ScrollArea>
      </div>
      <Toasts />
      <AppSounds />
      {import.meta.env.DEV && (
        <div className="phone:[&>div]:bottom-20 contents">
          <BreakpointIndicator />
        </div>
      )}
      <Suspense>
        {/* Clear of the buttons in the page margins. */}
        <div className="phone:hidden">
          <TanStackRouterDevtools
            toggleButtonProps={{
              style: { left: "65%", top: "0.7rem", bottom: "auto" },
            }}
          />
        </div>
      </Suspense>
    </I18nProvider>
  );
}
