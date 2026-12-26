export function shareToFacebook(currentUrl = window.location.href) {
  const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    currentUrl
  )}`;
  window.open(url, "_blank");
}

export function shareToX(currentUrl = window.location.href) {
  const url = `https://x.com/intent/post?text=${encodeURIComponent(currentUrl)}`;
  window.open(url, "_blank");
}

export function shareToThreads(currentUrl = window.location.href) {
  const url = `https://www.threads.com/intent/post?text=${encodeURIComponent(currentUrl)}`;
  window.open(url, "_blank");
}

export function copyLink(currentUrl = window.location.href) {
  return navigator.clipboard.writeText(currentUrl);
}
