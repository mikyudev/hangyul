import { useRef, useState } from "react";

const SUPPORT_EMAIL = "pyokyungbo@gmail.com";

function copyWithFallback(text: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

export function EmailCopyButton({ className = "" }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SUPPORT_EMAIL);
      } else {
        copyWithFallback(SUPPORT_EMAIL);
      }

      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      copyWithFallback(SUPPORT_EMAIL);
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[#111813] underline underline-offset-4 transition-colors hover:text-[#4F7A6A] ${className}`}
      aria-label={`${SUPPORT_EMAIL} 복사`}
      title="이메일 복사"
    >
      <span>{SUPPORT_EMAIL}</span>
      {copied ? <span className="text-[11px] text-[#4F7A6A]">복사됨</span> : null}
    </button>
  );
}
