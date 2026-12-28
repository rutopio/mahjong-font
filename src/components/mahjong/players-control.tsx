import { useTranslation } from "react-i18next";

import { SegmentedControl } from "@/components/ui/segmented-control";
import type { Players } from "@/lib/score-hand";

interface PlayersControlProps {
  players: Players;
  onPlayersChange: (players: Players) => void;
  isFree?: boolean;
  /** Offers to edit freely, without the rules of a game. */
  onFree?: () => void;
  earlyAction?: string;
  className?: string;
}

export function PlayersControl({
  players,
  onPlayersChange,
  isFree = false,
  onFree,
  ...props
}: PlayersControlProps) {
  const { t } = useTranslation();
  return (
    <SegmentedControl
      aria-label={t("players.label")}
      itemClassName="px-2 sm:px-3"
      options={[
        { value: "4", label: t("players.four") },
        { value: "3", label: t("players.three") },
        ...(onFree ? [{ value: "free", label: t("players.free") }] : []),
      ]}
      value={isFree ? "free" : String(players)}
      onValueChange={(value) => {
        if (value === "free") onFree?.();
        else onPlayersChange(value === "3" ? 3 : 4);
      }}
      {...props}
    />
  );
}
