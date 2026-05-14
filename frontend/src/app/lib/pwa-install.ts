export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export const PWA_INSTALL_PROMPT_EVENT = "hangyeol:pwa-install-available";

declare global {
  interface Window {
    __hangyeolInstallPrompt?: BeforeInstallPromptEvent;
  }
}

export function captureInstallPromptEvent(event: Event) {
  event.preventDefault();
  window.__hangyeolInstallPrompt = event as BeforeInstallPromptEvent;
  window.dispatchEvent(new Event(PWA_INSTALL_PROMPT_EVENT));
}

export function getCapturedInstallPrompt() {
  return window.__hangyeolInstallPrompt ?? null;
}

export function clearCapturedInstallPrompt() {
  window.__hangyeolInstallPrompt = undefined;
}

export async function ensurePwaServiceWorker(): Promise<"ready" | "needs-reload" | "unsupported" | "failed"> {
  if (!("serviceWorker" in navigator)) return "unsupported";

  try {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    return navigator.serviceWorker.controller ? "ready" : "needs-reload";
  } catch {
    return "failed";
  }
}
