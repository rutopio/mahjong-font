import { isTouchDevice } from "@/lib/is-touch-device";

/** Computers have share sheets too, but links to the sites are clearer there. */
export const canShareNatively = () =>
  isTouchDevice() && Boolean(navigator.share);

export async function shareNatively(title: string, url: string) {
  try {
    await navigator.share({ title, url });
  } catch {
    // Dismissing the share sheet is not an error.
  }
}

export function shareToFacebook(currentUrl: string) {
  const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    currentUrl
  )}`;
  window.open(url, "_blank");
}

export function shareToX(currentUrl: string) {
  const url = `https://x.com/intent/post?text=${encodeURIComponent(currentUrl)}`;
  window.open(url, "_blank");
}

export function shareToThreads(currentUrl: string) {
  const url = `https://www.threads.com/intent/post?text=${encodeURIComponent(currentUrl)}`;
  window.open(url, "_blank");
}

export function copyLink(currentUrl: string) {
  return navigator.clipboard.writeText(currentUrl);
}
