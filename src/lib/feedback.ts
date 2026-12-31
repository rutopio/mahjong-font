import { type ExternalToast, toast } from "sonner";
import { play } from "tonette";

type Message = Parameters<typeof toast.success>[0];

/** Says and sounds that something is on the clipboard. */
export function reportCopied(message: Message, options?: ExternalToast) {
  play("copy");
  toast.success(message, options);
}

/** Says and sounds that something did not work. */
export function reportFailed(message: Message) {
  play("failure");
  toast.error(message);
}
