import { BreakpointIndicator } from "@rutopio/ui/breakpoint-indicator";
import { PageTransition } from "@rutopio/ui/page-transition";
import { Toaster } from "@rutopio/ui/sonner";
import { createRootRoute, Outlet, useLocation } from "@tanstack/react-router";
import { lazy, Suspense, use, useState } from "react";

import "@/styles/globals.css";

import { Footer } from "@/components/layout/footer";
import { Frame } from "@/components/layout/frame";
import { Header } from "@/components/layout/header";
import { NotFound } from "@/components/layout/not-found";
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
  : () => null;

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

// Apply language before children render to avoid showing the previous locale on first paint.
function useLangSync() {
  const lang = useLang();
  if (!isLanguageLoaded(lang)) use(loadLanguage(lang));
  if (i18n.language !== lang) i18n.changeLanguage(lang);
  return lang;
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

// Query and hash updates retain page state and do not restart the entrance animation.
function AnimatedOutlet({ animate }: { animate: boolean }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const Page = animate ? PageTransition : StaticPage;
  const isHome = stripLocale(pathname) === "/";
  return (
    <Page key={pathname}>
      <div
        className={
          isHome
            ? "flex min-h-0 w-full min-w-0 flex-1 flex-col"
            : // Leave room for the floating page actions until they fit beside the text.
              "mx-auto flex w-full max-w-2xl min-w-0 flex-auto flex-col md:max-[54rem]:pr-14"
        }
      >
        <Outlet />
      </div>
    </Page>
  );
}

function RootComponent() {
  const lang = useLangSync();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isHome = stripLocale(pathname) === "/";
  const [entryPath, setEntryPath] = useState<string | null>(pathname);
  if (entryPath !== null && entryPath !== pathname) setEntryPath(null);
  return (
    <I18nProvider>
      <div
        key={lang}
        className="bg-frame relative flex h-dvh flex-col md:px-10 md:pb-10"
      >
        <a
          href="#main-content"
          className="focus:bg-background focus:outline-ring sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:outline-2"
        >
          {SKIP_LABEL[lang]}
        </a>
        <Frame />
        <Header />
        <div
          id={MAIN_SCROLL_ID}
          data-scroll-restoration-id={MAIN_SCROLL_ID}
          className={cn(
            "bg-background flex min-h-0 min-w-0 flex-1 flex-col",
            // The generator splits the panel into two panes that scroll on their own.
            !isHome && "overflow-y-auto overscroll-contain px-6"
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
            <AnimatedOutlet animate={entryPath !== pathname} />
          </main>
          {!isHome && <Footer />}
        </div>
      </div>
      <Toaster expand={false} closeButton position="top-center" />
      {import.meta.env.DEV && <BreakpointIndicator />}
      <Suspense>
        <TanStackRouterDevtools />
      </Suspense>
    </I18nProvider>
  );
}
