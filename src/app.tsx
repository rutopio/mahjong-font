import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import {
  createRouter,
  defaultStringifySearch,
  type RouterHistory,
  RouterProvider,
} from "@tanstack/react-router";
import { ThemeProvider } from "next-themes";
import { StrictMode } from "react";
import { MAIN_SCROLL_ID } from "./lib/main-scroll";
import { routeTree } from "./routeTree.gen";

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    scrollRestoration: true,
    scrollToTopSelectors: [`#${MAIN_SCROLL_ID}`],
    stringifySearch: (search) =>
      defaultStringifySearch(search).replaceAll("%7E", "~"),
  });
}

type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}

function Ready({ onReady }: { onReady: () => Promise<void> }) {
  useMountEffect(() => {
    void onReady();
  });
  return null;
}

/** Shared by the browser entry and the build-time prerender. */
export function App({
  router,
  onReady,
}: {
  router: AppRouter;
  onReady?: () => Promise<void>;
}) {
  return (
    <StrictMode>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
        disableTransitionOnChange
      >
        <RouterProvider router={router} />
      </ThemeProvider>
      {onReady && <Ready onReady={onReady} />}
    </StrictMode>
  );
}
