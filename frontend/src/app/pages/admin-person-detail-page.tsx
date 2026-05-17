import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  Loader2,
  MessageCircle,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import {
  backendToGuardian,
  backendToResident,
  careLevelOptions,
  channelOptions,
  consentStatusOptions,
  deriveFloor,
  dotDate,
  getEntityId,
  residentStatusOptions,
} from "../components/admin-person-detail/person-detail-data";
import {
  ActionButton,
  ActionLink,
  ConsentToggle,
  DetailRow,
  ProfileHeader,
  SectionShell,
  SelectInput,
  StatusBadge,
  TextInput,
  consentLabel,
  getAge,
  handleInternalNavigation,
} from "../components/admin-person-detail/person-detail-ui";
import type { GuardianProfile, ResidentProfile } from "../components/admin-person-detail/types";
import {
  getGuardianDetail,
  getResidentDetail,
  updateGuardianConsent,
  type ConsentStatus,
} from "../lib/management-api";

function NotFoundDetail() {
  return (
    <div className="bg-[#F6F8FB] text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[920px] px-5 py-16 sm:px-8">
            <section className="border border-[#DCE3EC] bg-white px-6 py-14 text-center">
              <p className="text-[18px] text-[#172033]" style={{ fontWeight: 820 }}>
                상세 정보를 찾을 수 없습니다.
              </p>
              <p className="mt-2 text-[13px] text-[#7A8898]">검색 결과에서 다시 선택해 주세요.</p>
              <div className="mt-6">
                <ActionLink href="/admin/search" icon={ArrowLeft}>검색으로 돌아가기</ActionLink>
              </div>
            </section>
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}

function ResidentDetail({
  resident,
  linkedGuardians,
  consentByGuardianId,
  onConsentChange,
  consentBusyGuardianId,
}: {
  resident: ResidentProfile;
  linkedGuardians: GuardianProfile[];
  consentByGuardianId: Record<string, ConsentStatus | undefined>;
  onConsentChange: (guardianId: string, next: ConsentStatus) => void;
  consentBusyGuardianId: string | null;
}) {
  const [draft, setDraft] = useState<ResidentProfile>(resident);
  const [editing, setEditing] = useState(false);
  const guardians = linkedGuardians;
  const latestGuardian = guardians[0];

  return (
    <>
      <ProfileHeader
        title={draft.name}
        subtitle={`${draft.floor} ${draft.room} · ${draft.careLevel}`}
        meta={`${draft.admissionDate} 입소 · 만 ${getAge(draft.birthDate)}세`}
        badge={<StatusBadge status={draft.status} />}
        icon={UserRound}
        actions={
          <>
            <ActionLink href={`/admin/workflow?resident=${draft.id}`} icon={MessageCircle} primary>
              알림톡 발송하기
            </ActionLink>
            <ActionButton icon={editing ? Check : Edit3} onClick={() => setEditing((current) => !current)}>
              {editing ? "수정 완료" : "정보 수정"}
            </ActionButton>
            {editing ? (
              <ActionButton
                icon={X}
                onClick={() => {
                  setDraft(resident);
                  setEditing(false);
                }}
              >
                취소
              </ActionButton>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <SectionShell title="기본 정보">
          <dl>
            <DetailRow
              label="이름"
              value={draft.name}
              editing={editing}
              editor={<TextInput value={draft.name} onChange={(name) => setDraft((current) => ({ ...current, name }))} />}
            />
            <DetailRow
              label="생년월일"
              value={draft.birthDate}
              editing={editing}
              editor={<TextInput value={draft.birthDate} onChange={(birthDate) => setDraft((current) => ({ ...current, birthDate }))} />}
            />
            <DetailRow label="나이" value={`만 ${getAge(draft.birthDate)}세`} />
            <DetailRow
              label="층"
              value={draft.floor}
              editing={editing}
              editor={<TextInput value={draft.floor} onChange={(floor) => setDraft((current) => ({ ...current, floor }))} />}
            />
            <DetailRow
              label="호실"
              value={draft.room}
              editing={editing}
              editor={<TextInput value={draft.room} onChange={(room) => setDraft((current) => ({ ...current, room }))} />}
            />
            <DetailRow
              label="입소일"
              value={draft.admissionDate}
              editing={editing}
              editor={<TextInput value={draft.admissionDate} onChange={(admissionDate) => setDraft((current) => ({ ...current, admissionDate }))} />}
            />
            <DetailRow
              label="등급"
              value={draft.careLevel}
              editing={editing}
              editor={<SelectInput value={draft.careLevel} options={careLevelOptions} onChange={(careLevel) => setDraft((current) => ({ ...current, careLevel }))} />}
            />
            <DetailRow
              label="상태"
              value={<StatusBadge status={draft.status} />}
              editing={editing}
              editor={<SelectInput value={draft.status} options={residentStatusOptions} onChange={(status) => setDraft((current) => ({ ...current, status }))} />}
            />
          </dl>
        </SectionShell>

        <SectionShell title="연결 보호자" description="보호자 상세와 알림톡 발송으로 이어집니다.">
          {guardians.length > 0 ? (
            <div className="grid gap-2">
              {guardians.map((guardian) => {
                const consent = consentByGuardianId[guardian.id];
                const busy = consentBusyGuardianId === guardian.id;
                return (
                  <div key={guardian.id} className="grid min-w-0 gap-3 border border-[#E0E6EE] bg-[#FBFCFE] p-4">
                    <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
                      <div className="min-w-0">
                        <p className="break-words text-[15px] text-[#172033]" style={{ fontWeight: 820 }}>{guardian.name}</p>
                        <p className="mt-0.5 break-words text-[12px] text-[#7A8898]">{guardian.relation}</p>
                      </div>
                      <div className="grid min-w-0 gap-1 sm:grid-cols-2 lg:justify-items-end">
                        <span className="min-w-0 break-words text-[13px] text-[#4E5866]">{guardian.channel}</span>
                        <span className="min-w-0 break-all text-[13px] tabular-nums text-[#303A49]">{guardian.phone}</span>
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-3 border-t border-[#E7ECF2] pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <ConsentToggle
                        status={consent}
                        busy={busy}
                        onChange={(next) => onConsentChange(guardian.id, next)}
                      />
                      <div className="flex min-w-0 flex-wrap gap-2 sm:justify-end">
                        <ActionLink href={`/admin/guardians/${guardian.id}`} icon={ArrowRight}>상세</ActionLink>
                        <ActionLink href={`/admin/workflow?guardian=${guardian.id}`} icon={MessageCircle}>발송</ActionLink>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="border border-dashed border-[#DCE3EC] bg-[#FBFCFE] px-4 py-8 text-center text-[13px] text-[#7A8898]">
              연결된 보호자가 없습니다.
            </p>
          )}
        </SectionShell>
      </div>

      <SectionShell title="최근 발송">
        <dl>
          <DetailRow label="대상" value={latestGuardian?.name ?? "없음"} />
          <DetailRow label="채널" value={latestGuardian?.channel ?? "없음"} />
          <DetailRow label="발송 시각" value={latestGuardian?.lastSent ?? "없음"} />
        </dl>
      </SectionShell>
    </>
  );
}

function GuardianDetail({
  guardian,
  linkedResident,
  allResidents,
}: {
  guardian: GuardianProfile;
  linkedResident: ResidentProfile | undefined;
  allResidents: ResidentProfile[];
}) {
  const [draft, setDraft] = useState<GuardianProfile>(guardian);
  const [editing, setEditing] = useState(false);
  const resident = linkedResident;

  return (
    <>
      <ProfileHeader
        title={draft.name}
        subtitle={resident ? `${resident.name} 보호자 · ${draft.relation}` : draft.relation}
        meta={`${draft.phone} · ${draft.channel} · 최근 발송 ${draft.lastSent}`}
        badge={<StatusBadge status={consentLabel[draft.consentStatus]} />}
        icon={UsersRound}
        actions={
          <>
            <ActionLink href={`/admin/workflow?guardian=${draft.id}`} icon={MessageCircle} primary>
              알림톡 발송하기
            </ActionLink>
            <ActionButton icon={editing ? Check : Edit3} onClick={() => setEditing((current) => !current)}>
              {editing ? "수정 완료" : "정보 수정"}
            </ActionButton>
            {editing ? (
              <ActionButton
                icon={X}
                onClick={() => {
                  setDraft(guardian);
                  setEditing(false);
                }}
              >
                취소
              </ActionButton>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <SectionShell title="보호자 정보">
          <dl>
            <DetailRow
              label="이름"
              value={draft.name}
              editing={editing}
              editor={<TextInput value={draft.name} onChange={(name) => setDraft((current) => ({ ...current, name }))} />}
            />
            <DetailRow
              label="관계"
              value={draft.relation}
              editing={editing}
              editor={<TextInput value={draft.relation} onChange={(relation) => setDraft((current) => ({ ...current, relation }))} />}
            />
            <DetailRow
              label="연락처"
              value={draft.phone}
              editing={editing}
              editor={<TextInput value={draft.phone} onChange={(phone) => setDraft((current) => ({ ...current, phone }))} />}
            />
            <DetailRow
              label="입소자"
              value={resident ? resident.name : "연결 필요"}
              editing={editing}
              editor={
                <SelectInput
                  value={draft.residentId}
                  options={allResidents.map((item) => item.id)}
                  onChange={(residentId) => setDraft((current) => ({ ...current, residentId }))}
                />
              }
            />
            <DetailRow
              label="채널"
              value={draft.channel}
              editing={editing}
              editor={<SelectInput value={draft.channel} options={channelOptions} onChange={(channel) => setDraft((current) => ({ ...current, channel }))} />}
            />
            <DetailRow
              label="상태"
              value={<StatusBadge status={consentLabel[draft.consentStatus]} />}
              editing={editing}
              editor={
                <SelectInput
                  value={draft.consentStatus}
                  options={consentStatusOptions}
                  optionLabel={(value) => consentLabel[value]}
                  onChange={(consentStatus) => setDraft((current) => ({ ...current, consentStatus }))}
                />
              }
            />
            <DetailRow
              label="최근 발송"
              value={draft.lastSent}
              editing={editing}
              editor={<TextInput value={draft.lastSent} onChange={(lastSent) => setDraft((current) => ({ ...current, lastSent }))} />}
            />
          </dl>
        </SectionShell>

        {resident ? (
          <SectionShell title="연결 입소자" description="보호자에게 발송할 메시지는 연결 입소자 기준으로 준비됩니다.">
            <div className="grid min-w-0 gap-4 overflow-hidden border border-[#E0E6EE] bg-[#FBFCFE] p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="min-w-0 break-words text-[18px] text-[#172033]" style={{ fontWeight: 840 }}>{resident.name}</p>
                  <StatusBadge status={resident.status} />
                </div>
                <p className="mt-1 break-words text-[13px] text-[#5F6D7E]">
                  {resident.floor} {resident.room} · {resident.careLevel} · {resident.admissionDate} 입소
                </p>
              </div>
              <div className="flex min-w-0 flex-wrap gap-2 lg:justify-end">
                <ActionLink href={`/admin/residents/${resident.id}`} icon={UserRound}>입소자 상세</ActionLink>
                <ActionLink href={`/admin/workflow?resident=${resident.id}`} icon={MessageCircle}>입소자 기준 발송</ActionLink>
              </div>
            </div>
          </SectionShell>
        ) : null}
      </div>
    </>
  );
}

export function AdminPersonDetailPage() {
  const entityId = getEntityId();
  const isGuardianPage = window.location.pathname.startsWith("/admin/guardians/");
  const idNum = Number(entityId);

  const [resident, setResident] = useState<ResidentProfile | undefined>();
  const [linkedGuardians, setLinkedGuardians] = useState<GuardianProfile[]>([]);
  const [consentByGuardianId, setConsentByGuardianId] = useState<Record<string, ConsentStatus | undefined>>({});
  const [consentBusyGuardianId, setConsentBusyGuardianId] = useState<string | null>(null);
  const [guardian, setGuardian] = useState<GuardianProfile | undefined>();
  const [linkedResident, setLinkedResident] = useState<ResidentProfile | undefined>();
  const [allResidents, setAllResidents] = useState<ResidentProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(idNum)) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        if (isGuardianPage) {
          const detail = await getGuardianDetail(idNum);
          if (cancelled) return;
          const allMapped: ResidentProfile[] = detail.residents.map((resident) => ({
            id: String(resident.residentId),
            name: resident.residentName,
            floor: deriveFloor(resident.room),
            room: resident.room ?? "",
            birthDate: resident.birthDate ? dotDate(resident.birthDate) : "1900.01.01",
            admissionDate: resident.admittedAt ? dotDate(resident.admittedAt) : "",
            careLevel: "장기요양 등급 미정",
            status: "일반",
            guardianIds: [String(detail.guardianId)],
          }));
          const firstLink = detail.residents[0];
          const linkedRes = firstLink
            ? allMapped.find((r) => r.id === String(firstLink.residentId))
            : undefined;
          setGuardian(
            backendToGuardian(
              detail,
              firstLink ? String(firstLink.residentId) : "",
              firstLink?.relationship ?? null,
              firstLink?.consentStatus ?? null,
            ),
          );
          setLinkedResident(linkedRes);
          setAllResidents(allMapped);
        } else {
          const detail = await getResidentDetail(idNum);
          if (cancelled) return;
          setResident(backendToResident(detail));
          setLinkedGuardians(
            detail.guardians.map((g) => ({
              id: String(g.guardianId),
              name: g.name,
              relation: g.relationship ?? "가족",
              phone: g.phone,
              residentId: String(detail.residentId),
              channel: "알림톡",
              consentStatus: g.consentStatus ?? "PENDING",
              lastSent: "미발송",
            })),
          );
          // consentStatus를 별도 맵으로 보관 (UI Guardian 타입 변경을 피함)
          const consentMap: Record<string, ConsentStatus | undefined> = {};
          for (const g of detail.guardians) {
            consentMap[String(g.guardianId)] = g.consentStatus;
          }
          setConsentByGuardianId(consentMap);
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idNum, isGuardianPage]);

  // 보호자별 수신 상태 토글 (PATCH /api/management/residents/{rid}/guardians/{gid}/consent)
  const handleConsentChange = async (guardianId: string, next: ConsentStatus) => {
    if (!resident) return;
    const ridNum = Number(resident.id);
    const gidNum = Number(guardianId);
    if (!Number.isFinite(ridNum) || !Number.isFinite(gidNum)) return;
    setConsentBusyGuardianId(guardianId);
    // 낙관적 업데이트
    const prev = consentByGuardianId[guardianId];
    setConsentByGuardianId((m) => ({ ...m, [guardianId]: next }));
    try {
      const updated = await updateGuardianConsent(ridNum, gidNum, next);
      // 응답의 guardians[]로 다시 동기화
      const consentMap: Record<string, ConsentStatus | undefined> = {};
      for (const g of updated.guardians) {
        consentMap[String(g.guardianId)] = g.consentStatus;
      }
      setConsentByGuardianId(consentMap);
    } catch {
      // 실패 시 롤백
      setConsentByGuardianId((m) => ({ ...m, [guardianId]: prev }));
    } finally {
      setConsentBusyGuardianId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-[#F6F8FB] text-[#172033]">
        <div className="flex min-h-[var(--app-vh)] items-start">
          <AdminSidebar />
          <main className="admin-dashboard-enter min-w-0 flex-1">
            <div className="mx-auto grid max-w-[1320px] gap-5 px-5 py-7 sm:px-8 lg:py-9">
              <div className="flex items-center justify-center gap-2 border border-[#DCE3EC] bg-white px-4 py-12 text-[13px] text-[#687383]">
                <Loader2 className="h-4 w-4 animate-spin" />
                상세 정보를 불러오는 중입니다.
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (notFound || (!resident && !guardian)) {
    return <NotFoundDetail />;
  }

  return (
    <div className="bg-[#F6F8FB] text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter min-w-0 flex-1">
          <div className="mx-auto grid max-w-[1320px] gap-5 px-5 py-7 sm:px-8 lg:py-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <a
                href="/admin/search"
                onClick={(event) => handleInternalNavigation(event, "/admin/search")}
                className="inline-flex h-9 items-center gap-2 border border-[#D8E0EA] bg-white px-3 text-[13px] text-[#4E5D70] transition hover:-translate-y-0.5 hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
                style={{ fontWeight: 740 }}
              >
                <ArrowLeft className="h-4 w-4" />
                검색으로 돌아가기
              </a>
              <span className="text-[12px] text-[#8A97A7]">
                {guardian ? "보호자 상세" : "입소자 상세"}
              </span>
            </div>

            {resident ? (
              <ResidentDetail
                resident={resident}
                linkedGuardians={linkedGuardians}
                consentByGuardianId={consentByGuardianId}
                onConsentChange={(gid, next) => { void handleConsentChange(gid, next); }}
                consentBusyGuardianId={consentBusyGuardianId}
              />
            ) : null}
            {guardian ? (
              <GuardianDetail
                guardian={guardian}
                linkedResident={linkedResident}
                allResidents={allResidents}
              />
            ) : null}
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
