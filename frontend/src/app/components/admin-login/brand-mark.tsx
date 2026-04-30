import { LogoText } from "../logo-text";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <a href="/" aria-label="한결 서비스 소개로 이동" className="flex items-center gap-3">
      <LogoText
        label="한결"
        withMark
        className="text-[20px] leading-none text-[#171D1A]"
        markClassName="h-9 w-9"
        textClassName="-ml-1 tracking-normal"
      />
      {!compact && (
        <span>
          <span className="block text-[12px] text-[#6B7785]">
            care communication admin
          </span>
        </span>
      )}
    </a>
  );
}
