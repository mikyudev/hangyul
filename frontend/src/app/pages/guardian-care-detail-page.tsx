import {
  Activity,
  Brain,
  CalendarDays,
  Camera,
  Dumbbell,
  HeartPulse,
  Home,
  Phone,
  ShieldCheck,
  Thermometer,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { type DetailSectionKey } from "../components/guardian-care-detail/detail-data";
import {
  CheckRow,
  InfoChip,
  NoteList,
  SectionCard,
  StaffRow,
  SummaryCard,
} from "../components/guardian-care-detail/detail-ui";
import { useGuardianCareDetail } from "../components/guardian-care-detail/use-guardian-care-detail";
import { buildTelHref } from "../lib/guardian-contact-utils";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";

type GuardianCareDetailPageProps = {
  routeKey: string;
  mode?: "guardian" | "admin-preview";
};

export function GuardianCareDetailPage({
  routeKey,
  mode = "guardian",
}: GuardianCareDetailPageProps) {
  const isAdminPreview = mode === "admin-preview";
  const [activeSection, setActiveSection] = useState<DetailSectionKey | null>(
    "activity",
  );
  const [showAllSections, setShowAllSections] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const {
    detailStatus,
    detailData,
    photos,
    photosLoading,
    photosLoadingMore,
    photosError,
    photoHasNext,
    loadMorePhotos,
    resolvePhotoUrl,
  } = useGuardianCareDetail({ routeKey, isAdminPreview });
  const [openingPhotoId, setOpeningPhotoId] = useState<number | null>(null);

  useEffect(() => {
    setActiveSection("activity");
    setShowAllSections(false);
  }, [routeKey]);

  if (detailStatus === "loading") {
    return (
      <div className="flex min-h-[var(--app-vh)] items-center justify-center bg-white text-[#5D6B7B]">
        불러오는 중입니다.
      </div>
    );
  }

  if (detailStatus === "forbidden") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          열람 권한이 없습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          해당 어르신의 보호자만 이 페이지를 확인할 수 있습니다.
        </p>
      </div>
    );
  }

  if (detailStatus === "notFound") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          상세 기록을 찾을 수 없습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          알림톡으로 받은 최신 링크를 다시 열어 주세요.
        </p>
      </div>
    );
  }

  if (detailStatus === "invalid") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          잘못된 링크입니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          링크 주소를 다시 확인해 주세요.
        </p>
      </div>
    );
  }

  if (detailStatus === "authFailed") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          보호자 인증을 완료하지 못했습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          알림톡으로 받은 상세 링크를 다시 열어 주세요.
        </p>
      </div>
    );
  }

  if (detailStatus === "error" || detailData === null) {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          상세 정보를 불러오지 못했습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          잠시 후 다시 시도해 주세요.
        </p>
      </div>
    );
  }

  const physical = detailData.sections.physicalSupport;
  const cognition = detailData.sections.cognition;
  const health = detailData.sections.healthNursing;
  const recovery = detailData.sections.recoveryTraining;
  const mealRecordCount = physical.meals.filter(
    (meal) => meal.amount !== "기록 없음",
  ).length;
  const statusItems = [
    {
      label: "식사",
      value: mealRecordCount > 0 ? "식사 기록 있음" : "기록 없음",
      icon: Utensils,
    },
    { label: "활동", value: detailData.inOuting, icon: Activity },
    {
      label: "건강",
      value: health.note.includes("안정") ? "안정적" : "확인 필요",
      icon: HeartPulse,
    },
    {
      label: "간호",
      value: health.nursingCare ? "간호관리 진행" : "기록 없음",
      icon: ShieldCheck,
    },
  ];
  const detailSections: Array<{
    key: DetailSectionKey;
    label: string;
    summary: string;
    icon: LucideIcon;
  }> = [
    {
      key: "basic",
      label: "사진",
      summary: `${detailData.resident.careGrade} · ${detailData.inOuting}`,
      icon: Camera,
    },
    {
      key: "activity",
      label: "식사활동",
      summary: `${mealRecordCount}끼 식사 · ${physical.walkOuting}`,
      icon: Utensils,
    },
    {
      key: "health",
      label: "건강간호",
      summary: health.vital,
      icon: HeartPulse,
    },
    {
      key: "cognition",
      label: "인지정서",
      summary: cognition.cognitionSupport ? "인지 지원 진행" : "기록 없음",
      icon: Brain,
    },
    {
      key: "training",
      label: "훈련",
      summary: recovery.program,
      icon: Dumbbell,
    },
  ];
  const selectedSection = detailSections.find(
    (section) => section.key === activeSection,
  );
  const shouldShowSection = (key: DetailSectionKey) =>
    showAllSections || activeSection === key;
  const inquiryTelHref = buildTelHref(detailData.facilityContactPhone);
  const inquiryDisabled = isAdminPreview || !inquiryTelHref;
  const handleBack = () => {
    window.location.href = isAdminPreview ? "/admin/care-details" : GUARDIAN_ROUTES.home;
  };
  const primaryNote =
    physical.note && physical.note !== "기록 없음"
      ? physical.note
      : "오늘 어르신의 케어 기록을 확인했습니다.";
  const openPhoto = (photoId: number) => {
    const popup = window.open("", "_blank");
    if (popup) {
      popup.opener = null;
      popup.document.write("사진을 불러오는 중입니다.");
    }

    setOpeningPhotoId(photoId);
    resolvePhotoUrl(photoId)
      .then((photoUrl) => {
        if (popup) {
          popup.location.href = photoUrl;
          return;
        }
        window.location.href = photoUrl;
      })
      .catch(() => {
        if (popup) {
          popup.close();
        }
      })
      .finally(() => setOpeningPhotoId(null));
  };

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F3F6F8] text-[#172033]">
      <header className="sticky top-0 z-20 border-b border-[#D8DEE8] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] w-full max-w-[640px] items-center justify-between px-4">
          <button
            type="button"
            onClick={handleBack}
            className="flex h-11 shrink-0 items-center justify-center rounded-[8px] border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#263247] shadow-[0_10px_26px_-22px_rgba(17,24,39,0.45)] transition hover:border-[#263247]"
            style={{ fontWeight: 820 }}
          >
            {isAdminPreview ? "목록으로" : "홈으로"}
          </button>
          <div className="min-w-0 flex-1 px-3 text-center">
            <p
              className={`truncate text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
            >
              한결 어르신 안부톡
            </p>
            <p
              className={`truncate text-[#172033] ${largeText ? "text-[18px]" : "text-[17px]"}`}
              style={{ fontWeight: 840 }}
            >
              {detailData.residentName} 어르신 소식
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLargeText((current) => !current)}
              aria-label={largeText ? "기본 글자 크기" : "큰 글자 크기"}
              aria-pressed={largeText}
              className={`flex h-11 w-11 items-center justify-center rounded-[8px] border text-[14px] transition ${
                largeText
                  ? "border-[#263247] bg-[#263247] text-white"
                  : "border-[#D8DEE8] bg-white text-[#263247]"
              }`}
              style={{ fontWeight: 840 }}
            >
              {largeText ? "가-" : "가+"}
            </button>
            <button
              type="button"
              onClick={() => setShowAllSections((current) => !current)}
              className={`flex h-11 items-center justify-center rounded-[8px] border px-3 text-[13px] transition ${
                showAllSections
                  ? "border-[#263247] bg-[#263247] text-white"
                  : "border-[#D8DEE8] bg-white text-[#263247]"
              }`}
              style={{ fontWeight: 780 }}
            >
              {showAllSections ? "접기" : "전체"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[640px] px-4 pb-24 pt-4">
        <section className="overflow-hidden rounded-[8px] border border-[#D8DEE8] bg-white shadow-[0_24px_58px_-44px_rgba(17,24,39,0.42)]">
          <div className="border-b border-[#E1E6ED] bg-[#263247] p-5 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-white/12 px-3 py-1.5 text-[14px] text-white">
                <CalendarDays className="h-3.5 w-3.5" />
                {detailData.recordDate}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-white/12 px-3 py-1.5 text-[14px] text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                시설 승인 기록
              </span>
            </div>

            <h1
              className={`mt-5 break-keep leading-tight text-white ${largeText ? "text-[32px]" : "text-[29px]"}`}
              style={{ fontWeight: 880 }}
            >
              <span>오늘 {detailData.residentName} 어르신은 </span>
              <br className="hidden min-[430px]:block" />
              <span>이렇게 지내셨어요.</span>
            </h1>

            <p
              className={`mt-4 break-keep leading-relaxed text-[#E6EBF1] ${largeText ? "text-[18px]" : "text-[16px]"}`}
            >
              {primaryNote}
            </p>
          </div>

          <div className="grid grid-cols-2 bg-white min-[520px]:grid-cols-4">
            {statusItems.map((item) => (
              <div
                key={item.label}
                className="min-h-[108px] border-r border-t border-[#E1E6ED] p-4 first:border-t-0 even:border-r-0 min-[520px]:border-t-0"
              >
                <div
                  className={`flex items-center gap-2 text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </div>
                <p
                  className={`mt-2 break-keep leading-snug text-[#172033] ${largeText ? "text-[17px]" : "text-[16px]"}`}
                  style={{ fontWeight: 820 }}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-[8px] border border-[#D8DEE8] bg-white p-4 shadow-[0_18px_44px_-38px_rgba(17,24,39,0.22)]">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p
                className={`text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
              >
                자세히 볼 내용
              </p>
              <h2
                className={`mt-1 text-[#172033] ${largeText ? "text-[22px]" : "text-[21px]"}`}
                style={{ fontWeight: 860 }}
              >
                궁금한 항목을 눌러 주세요
              </h2>
            </div>
            <span
              className={`shrink-0 rounded-[8px] bg-[#EEF6F1] px-3 py-1.5 text-[#3F7251] ${largeText ? "text-[14px]" : "text-[13px]"}`}
              style={{ fontWeight: 760 }}
            >
              {showAllSections ? "전체" : (selectedSection?.label ?? "선택 전")}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {detailSections.map((section) => {
              const Icon = section.icon;
              const selected =
                !showAllSections && activeSection === section.key;

              return (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => {
                    setActiveSection(section.key);
                    setShowAllSections(false);
                  }}
                  aria-pressed={selected}
                  className={`min-h-[96px] rounded-[8px] border p-3 text-left transition ${
                    selected
                      ? "border-[#263247] bg-[#F4F7FA] text-[#172033] shadow-[0_12px_30px_-26px_rgba(17,24,39,0.5)]"
                      : "border-[#D8DEE8] bg-white text-[#4E5866] hover:border-[#263247]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] ${
                        selected
                          ? "bg-[#263247] text-white"
                          : "bg-[#F4F7FA] text-[#687386]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={`break-keep ${largeText ? "text-[16px]" : "text-[14px]"}`}
                      style={{ fontWeight: 800 }}
                    >
                      {section.label}
                    </span>
                  </div>
                  <p
                    className={`mt-2 line-clamp-2 break-keep leading-snug text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
                  >
                    {section.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-4 space-y-4">
          {shouldShowSection("basic") ? (
            <>
              <section className="overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-white">
                {photos.length > 0 ? (
                  <>
                    <div className="grid grid-cols-2 gap-1 p-1">
                      {photos.map((photo) => (
                        <button
                          key={photo.photoId}
                          type="button"
                          onClick={() => openPhoto(photo.photoId)}
                          disabled={openingPhotoId === photo.photoId}
                          className="block aspect-square overflow-hidden bg-[#F3F4F6] disabled:cursor-wait disabled:opacity-70"
                        >
                          <img
                            src={photo.thumbnailUrl ?? ""}
                            alt="활동 사진"
                            loading="eager"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                    {photoHasNext ? (
                      <div className="border-t border-[#E5E7EB] p-3">
                        <button
                          type="button"
                          onClick={loadMorePhotos}
                          disabled={photosLoadingMore}
                          className={`flex h-11 w-full items-center justify-center rounded-[8px] border border-[#E5E7EB] bg-white text-[#374151] transition ${
                            largeText ? "text-[15px]" : "text-[14px]"
                          } disabled:cursor-not-allowed disabled:opacity-55`}
                          style={{ fontWeight: 780 }}
                        >
                          {photosLoadingMore ? "사진을 불러오는 중입니다" : "사진 더 보기"}
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-[linear-gradient(135deg,#FAFAFA,#F3F4F6)] text-center">
                    <div className="px-5">
                      <Camera className="mx-auto h-8 w-8 text-[#9CA3AF]" />
                      <p
                        className={`mt-3 text-[#374151] ${largeText ? "text-[20px]" : "text-[18px]"}`}
                        style={{ fontWeight: 800 }}
                      >
                        {photosLoading
                          ? "사진을 불러오는 중입니다"
                          : photosError
                            ? "사진을 불러오지 못했습니다"
                            : "오늘은 등록된 사진이 없습니다"}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p
                      className={`text-[#6B7280] ${largeText ? "text-[13px]" : "text-[12px]"}`}
                    >
                      어르신 기본 정보
                    </p>
                    <h2
                      className={`mt-1 break-keep text-[#111827] ${largeText ? "text-[24px]" : "text-[22px]"}`}
                      style={{ fontWeight: 840 }}
                    >
                      {detailData.residentName} 어르신
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full bg-[#F3F4F6] px-3 py-1.5 text-[#374151] ${largeText ? "text-[14px]" : "text-[13px]"}`}
                    style={{ fontWeight: 800 }}
                  >
                    {detailData.resident.careGrade}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 min-[430px]:grid-cols-3">
                  <SummaryCard
                    label="생년월일"
                    value={detailData.resident.birthDate}
                    icon={CalendarDays}
                    largeText={largeText}
                  />
                  <SummaryCard
                    label="인정번호"
                    value={detailData.resident.careNumber}
                    icon={ShieldCheck}
                    largeText={largeText}
                  />
                  <SummaryCard
                    label="외출"
                    value={detailData.inOuting}
                    icon={Home}
                    largeText={largeText}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    ...detailData.resident.conditionTags,
                    ...detailData.resident.assistiveDeviceTags,
                  ].map((tag) => (
                    <InfoChip key={tag} largeText={largeText}>
                      {tag}
                    </InfoChip>
                  ))}
                </div>
              </section>
            </>
          ) : null}

          {shouldShowSection("activity") ? (
            <>
              <section className="grid gap-2 min-[430px]:grid-cols-3">
                {physical.meals.map((meal) => (
                  <div
                    key={meal.label}
                    className={`flex min-h-[74px] items-center gap-3 rounded-[8px] border p-4 min-[430px]:block ${
                      meal.amount === "기록 없음"
                        ? "border-[#E5E7EB] bg-[#F4F4F5] text-[#71717A]"
                        : "border-[#D1D5DB] bg-white text-[#111827]"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-white/70 min-[430px]:h-auto min-[430px]:w-auto min-[430px]:justify-start min-[430px]:bg-transparent">
                      <Utensils className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`opacity-75 ${largeText ? "text-[14px]" : "text-[13px]"}`}
                      >
                        {meal.label}
                      </p>
                      <p
                        className={`mt-0.5 break-keep leading-tight min-[430px]:mt-1 ${largeText ? "text-[17px]" : "text-[15px]"}`}
                        style={{ fontWeight: 800 }}
                      >
                        {meal.amount}
                      </p>
                    </div>
                  </div>
                ))}
              </section>

              <SectionCard
                eyebrow="식사 · 신체활동"
                title="일상 케어 기록"
                icon={Activity}
                largeText={largeText}
              >
                <NoteList
                  notes={[
                    physical.note,
                    `배변 기록: ${physical.toilet}`,
                    `산책·외출: ${physical.walkOuting}`,
                  ]}
                  largeText={largeText}
                />
                <div className="mt-4 grid gap-2">
                  <CheckRow
                    label="개인위생 지원"
                    checked={physical.hygieneSupport}
                    largeText={largeText}
                  />
                  <CheckRow
                    label="목욕 지원"
                    checked={physical.bathingSupport}
                    largeText={largeText}
                  />
                  <CheckRow
                    label="체위변경"
                    checked={physical.repositioning}
                    largeText={largeText}
                  />
                  <CheckRow
                    label="이동도움 및 기능 유지"
                    checked={physical.mobilitySupport}
                    largeText={largeText}
                  />
                </div>
              </SectionCard>
            </>
          ) : null}

          {shouldShowSection("health") ? (
            <SectionCard
              eyebrow="건강 · 간호"
              title="오늘의 건강 상태"
              icon={HeartPulse}
              largeText={largeText}
            >
              <div className="mb-4 rounded-[8px] bg-[#F4F4F5] p-4">
                <div className="flex items-center gap-2 text-[#4B5563]">
                  <Thermometer className="h-4 w-4" />
                  <span className={largeText ? "text-[14px]" : "text-[13px]"}>
                    혈압 / 체온
                  </span>
                </div>
                <p
                  className={`mt-2 text-[#111827] ${largeText ? "text-[20px]" : "text-[18px]"}`}
                  style={{ fontWeight: 820 }}
                >
                  {health.vital}
                </p>
              </div>
              <NoteList notes={[health.note]} largeText={largeText} />
              <div className="mt-4 grid gap-2">
                <CheckRow
                  label="건강관리"
                  checked={health.healthCare}
                  largeText={largeText}
                />
                <CheckRow
                  label="간호관리"
                  checked={health.nursingCare}
                  largeText={largeText}
                />
                <CheckRow
                  label="응급서비스"
                  checked={health.emergency}
                  largeText={largeText}
                />
              </div>
            </SectionCard>
          ) : null}

          {shouldShowSection("cognition") ? (
            <SectionCard
              eyebrow="인지 · 의사소통"
              title="대화와 정서 지원"
              icon={Brain}
              largeText={largeText}
            >
              <NoteList notes={[cognition.note]} largeText={largeText} />
              <div className="mt-4 grid gap-2">
                <CheckRow
                  label="인지관리 지원"
                  checked={cognition.cognitionSupport}
                  largeText={largeText}
                />
                <CheckRow
                  label="말벗 및 격려"
                  checked={cognition.communication}
                  largeText={largeText}
                />
              </div>
            </SectionCard>
          ) : null}

          {shouldShowSection("training") ? (
            <SectionCard
              eyebrow="기능회복훈련"
              title="운동 및 프로그램"
              icon={Dumbbell}
              largeText={largeText}
            >
              <NoteList
                notes={[recovery.program, recovery.note]}
                largeText={largeText}
              />
              <div className="mt-4 grid gap-2">
                <CheckRow
                  label="신체·일상생활 동작훈련"
                  checked={recovery.dailyTraining}
                  largeText={largeText}
                />
                <CheckRow
                  label="인지기능 향상훈련"
                  checked={recovery.cognitiveTraining}
                  largeText={largeText}
                />
                <CheckRow
                  label="물리·작업치료"
                  checked={recovery.physicalTherapy}
                  largeText={largeText}
                />
              </div>
            </SectionCard>
          ) : null}
        </div>

        <section className="mt-4 rounded-[8px] border border-[#E5E7EB] bg-white p-5">
          <h2
            className={`text-[#111827] ${largeText ? "text-[21px]" : "text-[19px]"}`}
            style={{ fontWeight: 820 }}
          >
            담당 기록자
          </h2>
          <div className="mt-4 space-y-3">
            <StaffRow
              label="생활 케어"
              value={physical.writer}
              largeText={largeText}
            />
            <StaffRow
              label="건강 간호"
              value={health.writer}
              largeText={largeText}
            />
            <StaffRow
              label="인지 지원"
              value={cognition.writer}
              largeText={largeText}
            />
            <StaffRow
              label="기능회복훈련"
              value={recovery.writer}
              largeText={largeText}
            />
          </div>
        </section>

        <section className="mt-4 rounded-[8px] bg-[#111827] p-5 text-white">
          <div className="flex gap-3">
            <Home className="mt-1 h-5 w-5 shrink-0 text-[#D1D5DB]" />
            <div>
              <h2
                className={`break-keep text-white ${largeText ? "text-[21px]" : "text-[19px]"}`}
                style={{ fontWeight: 820 }}
              >
                {detailData.facilityName} 드림
              </h2>
              <p
                className={`mt-2 break-keep leading-relaxed text-[#D1D5DB] ${largeText ? "text-[16px]" : "text-[14px]"}`}
              >
                본 내용은 보호자님께서 수신 동의하신 어르신 일일 케어
                알림입니다. 응급 상황이나 즉시 확인이 필요한 내용은 별도로
                연락드리겠습니다.
              </p>
            </div>
          </div>
          {inquiryDisabled ? (
            <button
              type="button"
              disabled
              className={`mt-5 flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-[8px] bg-white/65 text-[#6B7280] ${
                largeText ? "text-[16px]" : "text-[15px]"
              }`}
              style={{ fontWeight: 800 }}
            >
              <Phone className="h-4 w-4" />
              시설에 문의하기
            </button>
          ) : (
            <a
              href={inquiryTelHref ?? "#"}
              className={`mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-white text-[#111827] ${
                largeText ? "text-[16px]" : "text-[15px]"
              }`}
              style={{ fontWeight: 800 }}
            >
              <Phone className="h-4 w-4" />
              시설에 문의하기
            </a>
          )}
          {inquiryDisabled ? (
            <p
              className={`mt-2 text-center text-[#D1D5DB] ${largeText ? "text-[13px]" : "text-[12px]"}`}
            >
              {isAdminPreview
                ? "관리자 미리보기에서는 문의 기능이 비활성화됩니다."
                : "시설 연락처가 등록되지 않아 문의하기를 사용할 수 없습니다."}
            </p>
          ) : null}
        </section>

        <p
          className={`px-2 py-5 text-center leading-relaxed text-[#6B7280] ${largeText ? "text-[13px]" : "text-[12px]"}`}
        >
          상세 기록 ID {detailData.detailId} · 어르신 ID {detailData.residentId}
        </p>
      </main>
    </div>
  );
}
