export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <a href="/" aria-label="한결 서비스 소개로 이동" className="flex items-center gap-3">
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F7FBF8] ring-1 ring-[#D7E6DC]">
        <span className="absolute h-7 w-7 rounded-full border-[3px] border-[#E0A193]" />
        <span className="absolute bottom-2 right-1.5 h-4 w-7 -rotate-12 rounded-[999px_999px_999px_0] bg-[#A9B78E]" />
        <span className="relative h-3.5 w-3.5 rounded-full bg-[#7E8E6D]" />
      </span>
      {!compact && (
        <span>
          <span className="block text-[20px] leading-none tracking-[-0.04em] text-[#6F8060]" style={{ fontWeight: 760 }}>
            한결
          </span>
          <span className="mt-1 block text-[12px] tracking-[-0.01em] text-[#6B7785]">
            care communication admin
          </span>
        </span>
      )}
    </a>
  );
}
