type LogoTextProps = {
  className?: string;
  label?: string;
  withMark?: boolean;
  markClassName?: string;
  textClassName?: string;
  tone?: "dark" | "light";
  grow?: boolean;
};

type EvergreenLogoMarkProps = {
  className?: string;
  tone?: "dark" | "light";
  grow?: boolean;
  title?: string;
};

export function EvergreenLogoMark({
  className = "",
  tone = "dark",
  grow = false,
  title = "한결 사철나무 로고",
}: EvergreenLogoMarkProps) {
  const leafColor = tone === "light" ? "#F8F7F1" : "#1F2A21";
  const stemColor = tone === "light" ? "#D9CCB8" : "#4A3824";

  return (
    <svg
      viewBox="0 0 128 178"
      role="img"
      aria-label={title}
      className={`evergreen-logo-mark ${grow ? "evergreen-logo-mark--grow" : ""} ${className}`}
      fill="none"
    >
      <path
        className="evergreen-trunk"
        d="M64 160V16"
        pathLength={1}
        stroke={stemColor}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        className="evergreen-leaf evergreen-leaf-top"
        d="M64 44C51.5 30.5 38.5 30.5 26.5 34.5C33 53.5 48.5 62 64 61.5C79.5 62 95 53.5 101.5 34.5C89.5 30.5 76.5 30.5 64 44Z"
        fill={leafColor}
      />
      <path
        className="evergreen-leaf evergreen-leaf-mid"
        d="M64 79C46.5 60.5 29.5 60 15.5 66.5C25 91 43.5 102 64 101C84.5 102 103 91 112.5 66.5C98.5 60 81.5 60.5 64 79Z"
        fill={leafColor}
      />
      <path
        className="evergreen-leaf evergreen-leaf-bottom"
        d="M64 116C42.5 91.5 20 91.5 4.5 100C18 130 40.5 143 64 140.5C87.5 143 110 130 123.5 100C108 91.5 85.5 91.5 64 116Z"
        fill={leafColor}
      />
    </svg>
  );
}

export function LogoText({
  className = "",
  label = "한결",
  withMark = false,
  markClassName = "h-7 w-7",
  textClassName = "",
  tone = "dark",
  grow = false,
}: LogoTextProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap ${className}`}
      style={{
        fontFamily: '"Noto Sans KR", "Wanted Sans", "Pretendard", "SUIT", sans-serif',
        fontWeight: 700,
        letterSpacing: 0,
      }}
    >
      {withMark ? <EvergreenLogoMark className={markClassName} tone={tone} grow={grow} /> : null}
      <span className={textClassName}>{label}</span>
    </span>
  );
}
