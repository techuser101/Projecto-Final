const DISMISS_KEY = "pwa-install-dismissed";
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) {
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Service worker registration failed:", error);
    });
  });
}

export function applyStandaloneClass() {
  if (isStandaloneDisplayMode()) {
    document.documentElement.classList.add("pwa-standalone");
  }
}

export function isStandaloneDisplayMode() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    ("standalone" in navigator && (navigator as Navigator & { standalone?: boolean }).standalone === true)
  );
}

export function isIosSafari() {
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIOS && isSafari;
}

export function supportsNativeInstallPrompt() {
  return "onbeforeinstallprompt" in window;
}

export function wasInstallPromptDismissedRecently() {
  const dismissedAt = localStorage.getItem(DISMISS_KEY);
  if (!dismissedAt) {
    return false;
  }

  const elapsed = Date.now() - Number(dismissedAt);
  return Number.isFinite(elapsed) && elapsed < DISMISS_TTL_MS;
}

export function markInstallPromptDismissed() {
  localStorage.setItem(DISMISS_KEY, String(Date.now()));
}
