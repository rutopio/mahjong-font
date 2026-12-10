import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import { localeForPath } from "@/lib/locale";

export const Route = createFileRoute("/$locale")({
  beforeLoad: ({ params }) => {
    if (localeForPath(`/${params.locale}`).prefix !== `/${params.locale}`) {
      throw notFound();
    }
  },
  component: Outlet,
});
