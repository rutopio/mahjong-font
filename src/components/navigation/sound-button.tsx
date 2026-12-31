import { SpeakerHighIcon, SpeakerSlashIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { FluidHoverControls } from "@rutopio/ui/fluid-hover-controls";
import { useTranslation } from "react-i18next";
import { useMuted } from "tonette";

function useSoundSwitch() {
  const { t } = useTranslation();
  const [isMuted, setMuted] = useMuted();
  return {
    label: t(isMuted ? "ui.unmuteSounds" : "ui.muteSounds"),
    icon: isMuted ? (
      <SpeakerSlashIcon className="size-5" aria-hidden="true" />
    ) : (
      <SpeakerHighIcon className="size-5" aria-hidden="true" />
    ),
    toggle: () => setMuted(!isMuted),
  };
}

/** In the square where the margins meet, below the logo. */
export function CornerSoundButton() {
  const { label, icon, toggle } = useSoundSwitch();
  return (
    <div className="phone:hidden size-margin fixed bottom-0 left-0 z-10 flex items-center justify-center">
      <FluidHoverControls
        compact
        label={label}
        className="base-site-header-actions"
      >
        <Button
          type="button"
          variant="ghost"
          className="h-9 w-11 rounded-lg [&_svg]:size-5!"
          aria-label={label}
          title={label}
          data-sound="toggle"
          onClick={toggle}
        >
          {icon}
        </Button>
      </FluidHoverControls>
    </div>
  );
}

/** A row of the phone menu, as phones have no page margin. */
export function MenuSoundButton({ className }: { className: string }) {
  const { label, icon, toggle } = useSoundSwitch();
  return (
    <button
      type="button"
      className={className}
      data-sound="toggle"
      onClick={toggle}
    >
      {icon}
      <span className="flex-1">{label}</span>
    </button>
  );
}
