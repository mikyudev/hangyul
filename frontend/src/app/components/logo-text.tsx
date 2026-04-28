type LogoTextProps = {
  className?: string;
  label?: string;
};

export function LogoText({ className = "", label = "한결" }: LogoTextProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap ${className}`}
      style={{
        fontFamily:
          '"Sniglet", "Jua", "Wanted Sans", "Pretendard", "SUIT", "Noto Sans KR", sans-serif',
        fontWeight: 800,
        letterSpacing: 0,
      }}
    >
      {label}
    </span>
  );
}
