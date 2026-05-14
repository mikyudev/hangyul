import { useEffect, useState } from "react";
import { CheckCircle2, Download } from "lucide-react";
import {
  clearCapturedInstallPrompt,
  ensurePwaServiceWorker,
  getCapturedInstallPrompt,
  PWA_INSTALL_PROMPT_EVENT,
  type BeforeInstallPromptEvent,
} from "../../lib/pwa-install";

function isStandaloneMode() {
  if (typeof window === "undefined") return false;
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || navigatorWithStandalone.standalone === true;
}

export function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window === "undefined" ? null : getCapturedInstallPrompt(),
  );
  const [installed, setInstalled] = useState(isStandaloneMode);
  const [message, setMessage] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    const handleInstallPromptAvailable = () => {
      setInstallPrompt(getCapturedInstallPrompt());
      setMessage(null);
    };
    const handleInstalled = () => {
      setInstalled(true);
      clearCapturedInstallPrompt();
      setInstallPrompt(null);
      setMessage("한결 앱 설치가 완료되었습니다.");
    };

    handleInstallPromptAvailable();
    window.addEventListener(PWA_INSTALL_PROMPT_EVENT, handleInstallPromptAvailable);
    window.addEventListener("appinstalled", handleInstalled);
    setInstalled(isStandaloneMode());

    return () => {
      window.removeEventListener(PWA_INSTALL_PROMPT_EVENT, handleInstallPromptAvailable);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const promptInstall = async (promptEvent: BeforeInstallPromptEvent) => {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    clearCapturedInstallPrompt();
    setInstallPrompt(null);
    if (choice.outcome === "accepted") {
      setInstalled(true);
      setMessage("한결 앱 설치가 완료되었습니다.");
    } else {
      setMessage("설치를 취소했습니다. 필요할 때 다시 눌러 주세요.");
    }
  };

  const handleInstall = async () => {
    if (installed) return;
    const promptEvent = installPrompt ?? getCapturedInstallPrompt();
    if (promptEvent) {
      await promptInstall(promptEvent);
      return;
    }

    setPreparing(true);
    const status = await ensurePwaServiceWorker();
    const preparedPrompt = getCapturedInstallPrompt();
    setPreparing(false);

    if (preparedPrompt) {
      await promptInstall(preparedPrompt);
      return;
    }

    if (status === "needs-reload") {
      setMessage("설치 준비가 끝나서 화면을 한 번 새로고침합니다. 다시 열리면 앱 설치를 눌러 주세요.");
      window.setTimeout(() => window.location.reload(), 700);
      return;
    }

    if (status === "unsupported") {
      setMessage("현재 브라우저에서는 앱 설치 버튼을 지원하지 않습니다. Chrome 또는 Edge에서 열어 주세요.");
      return;
    }

    setMessage("Chrome 주소창 오른쪽의 설치 아이콘 또는 메뉴 > 저장 및 공유 > 앱 설치를 이용해 주세요.");
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EEF6F1]">
          <img src="/icons/hangyeol-app-192.png" alt="" className="h-full w-full object-cover" />
          {installed ? (
            <span className="absolute bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#2F6B48] shadow-sm">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          ) : null}
        </span>
        <div className="min-w-0">
          <p className="text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
            한결 앱으로 설치
          </p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-[#687383]">
            Windows 바탕화면과 시작 메뉴에서 바로 열 수 있습니다.
          </p>
          {message ? <p className="mt-1 text-[12.5px] text-[#2F6B48]">{message}</p> : null}
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          void handleInstall();
        }}
        disabled={installed || preparing}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033] disabled:cursor-default disabled:bg-[#E9EDF3] disabled:text-[#687383]"
        style={{ fontWeight: 760 }}
      >
        {installed ? <CheckCircle2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        {installed ? "설치 완료" : preparing ? "준비 중" : "앱 설치"}
      </button>
    </section>
  );
}
