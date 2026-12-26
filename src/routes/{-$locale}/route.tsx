import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import { localeForPath } from "@/lib/locale";

// One optional segment for every language, so switching it keeps the page mounted.
export const Route = createFileRoute("/{-$locale}")({
  beforeLoad: ({ params }) => {
    if (
      params.locale !== undefined &&
      localeForPath(`/${params.locale}`).prefix !== `/${params.locale}`
    ) {
      throw notFound();
    }
  },
  component: Outlet,
});
