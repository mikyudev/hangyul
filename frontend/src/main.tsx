import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import { captureInstallPromptEvent, ensurePwaServiceWorker } from "./app/lib/pwa-install";
import "./styles/index.css";

window.addEventListener("beforeinstallprompt", captureInstallPromptEvent);

createRoot(document.getElementById("root")!).render(<App />);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void ensurePwaServiceWorker().catch(() => {
      // PWA install support should never block the admin app itself.
    });
  });
}
