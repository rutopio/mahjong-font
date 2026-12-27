import { createFileRoute } from "@tanstack/react-router";
import { MudazumoPage } from "@/components/pages/mudazumo-page";

export const Route = createFileRoute("/{-$locale}/mudazumo/")({
  component: MudazumoPage,
});
