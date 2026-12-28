import { createFileRoute } from "@tanstack/react-router";
import { FontPage } from "@/components/pages/font-page";

export const Route = createFileRoute("/{-$locale}/font/")({
  component: FontPage,
});
