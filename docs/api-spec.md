# API 명세서 (구현 동기화본)

- 기준 시각: 2026-05-17
- 기준 코드: `backend/` + `ai-refiner/`
- 범위: 구현된 외부 호출 API 전체
  - 포함: Backend 컨트롤러 API, OAuth2 진입/콜백 경로, ai-refiner `/healthz`
  - 제외: 정적 리소스 경로, actuator 일반 경로

---

## 1) 공통 규칙

### 1.1 응답 형식

대부분의 Backend API는 아래 `ApiResponse<T>` 래퍼를 사용한다.

```json
{
  "status": 200,
  "message": "처리 결과 메시지",
  "data": {}
}
```

예외:
- `POST /api/auth/login`, `POST /api/auth/reissue`, `POST /api/auth/logout`: 평문 문자열
- `GET/PATCH /api/user/me`, `DELETE /api/user/me`: DTO 또는 평문 문자열
- `POST /api/admin/users/facility`: DTO 직접 반환
- `GET /api/records/uploads/care-records/{uploadId}/events`: SSE 스트림
- OAuth2 경로: 302 Redirect

### 1.2 인증/권한

- Access Token: `Authorization: Bearer <access_token>`
- Refresh Token: `Cookie: refresh_token=<token>`
- Admin API Key: `X-Admin-Api-Key: <key>`

### 1.3 공통 에러 코드(`ErrorCode`)

| 코드 | HTTP | 메시지 |
| --- | --- | --- |
| INVALID_REQUEST | 400 | 잘못된 요청입니다. |
| UNAUTHORIZED | 401 | 인증 정보가 올바르지 않습니다. |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다. |
| FORBIDDEN | 403 | 접근 권한이 없습니다. |
| DRAFT_NOT_FOUND | 404 | 초안을 찾을 수 없습니다. |
| RESIDENT_NOT_FOUND | 404 | 어르신 정보를 찾을 수 없습니다. |
| GUARDIAN_NOT_FOUND | 404 | 보호자 정보를 찾을 수 없습니다. |
| DRAFT_NOT_EDITABLE | 409 | 초안 상태에서만 수정할 수 있습니다. |
| DRAFT_NOT_APPROVABLE | 409 | 초안 상태에서만 승인할 수 있습니다. |
| REFINED_RECORD_NOT_APPROVED | 409 | 승인된 기록만 발송할 수 있습니다. |
| UPLOAD_NOT_FOUND | 404 | 업로드를 찾을 수 없습니다. |
| NOTIFICATION_NOT_FOUND | 404 | 발송 건을 찾을 수 없습니다. |
| NOTIF_PROVIDER_ERROR | 502 | 알림톡 제공자 호출에 실패했습니다. |
| INTERNAL_SERVER_ERROR | 500 | 서버 내부 오류가 발생했습니다. |

---

## 2) 구현 API 인벤토리 (전체)

### 2.1 Auth

| Method | Path | Function |
| --- | --- | --- |
| POST | `/api/auth/login` | login |
| POST | `/api/auth/reissue` | reissue |
| POST | `/api/auth/logout` | logout |

### 2.2 User

| Method | Path | Function |
| --- | --- | --- |
| GET | `/api/user/me` | getCurrentUser |
| PATCH | `/api/user/me` | updateUserProfile |
| DELETE | `/api/user/me` | withdraw |

### 2.3 Admin

| Method | Path | Function |
| --- | --- | --- |
| POST | `/api/admin/users/facility` | createFacility |

### 2.4 Management

| Method | Path | Function |
| --- | --- | --- |
| GET | `/api/management/guardians` | listGuardians |
| GET | `/api/management/guardians/{guardianId}` | getGuardianDetail |
| GET | `/api/management/residents` | listResidents |
| GET | `/api/management/resident-guardians` | listResidentGuardianLinks |
| GET | `/api/management/residents/{residentId}` | getResidentDetail |
| GET | `/api/management/residents/{residentId}/details/{detailId}` | 관리자 어르신 상세 본문 조회 |
| GET | `/api/management/residents/{residentId}/details/{detailId}/photos` | 관리자 상세 연계 프로그램 사진 조회 (페이징) |
| GET | `/api/management/residents/{residentId}/details/{detailId}/photos/{photoId}/url` | 관리자 상세 사진 원본 URL 발급 |
| POST | `/api/management/residents` | createResident |
| PATCH | `/api/management/residents/{residentId}` | updateResident |
| DELETE | `/api/management/residents/{residentId}` | deleteResident |
| POST | `/api/management/guardians` | createGuardian |
| PATCH | `/api/management/guardians/{guardianId}` | updateGuardian |
| DELETE | `/api/management/guardians/{guardianId}` | deleteGuardian |
| PATCH | `/api/management/residents/{residentId}/guardians/{guardianId}/consent` | updateGuardianConsent |

### 2.5 Records - Draft

| Method | Path | Function |
| --- | --- | --- |
| GET | `/api/records/drafts?uploadId={uploadId}&targetDate={targetDate}` | listDrafts |
| GET | `/api/records/drafts/{draftId}` | getDraftDetail |
| GET | `/api/records/drafts/{draftId}/preview` | getDraftPreview |
| PATCH | `/api/records/drafts/{draftId}/text` | editDraftText |
| PATCH | `/api/records/drafts/approve` | approveDrafts |
| POST | `/api/records/drafts/approve/{pendingApprovalId}/decision` | decideApproveDraftsDuplicate |

### 2.6 Records - Upload

| Method | Path | Function |
| --- | --- | --- |
| POST | `/api/records/uploads/residents` | uploadResidentBase |
| POST | `/api/records/uploads/residents/{pendingUploadId}/decision` | decideResidentBaseDuplicate |
| POST | `/api/records/uploads/guardians` | uploadGuardianBase |
| POST | `/api/records/uploads/guardians/{pendingUploadId}/decision` | decideGuardianBaseDuplicate |
| POST | `/api/records/uploads/care-records` | uploadCareRecords |
| POST | `/api/records/uploads/care-records/{pendingUploadId}/decision` | decideCareRecordDuplicate |
| GET | `/api/records/uploads/care-records/{uploadId}/events` | subscribeCareRecordUploadEvents (SSE) |
| POST | `/api/records/uploads/monthly-programs` | uploadMonthlyProgram |
| POST | `/api/records/uploads/monthly-programs/{pendingUploadId}/decision` | decideMonthlyProgramDuplicate |

> 참고: 아래 2개는 현재 구현에서 제거됨 (문서에서 삭제 반영)
> - `GET /api/records/uploads/care-records`
> - `GET /api/records/uploads/care-records/{uploadId}`

### 2.7 Programs - Monthly

| Method | Path | Function |
| --- | --- | --- |
| GET | `/api/programs/monthly` | getMonthlyProgram |
| PATCH | `/api/programs/monthly/{monthlyProgramId}` | updateMonthlyProgram |
| DELETE | `/api/programs/monthly/{monthlyProgramId}` | deleteMonthlyProgram |

### 2.8 OAuth2 (Spring Security)

| Method | Path | Function |
| --- | --- | --- |
| GET | `/api/oauth2/authorization/{registrationId}` | OAuth2 authorization start |
| GET | `/api/oauth2/callback/{registrationId}` | OAuth2 callback handling |

### 2.9 AI Refiner

| Method | Path | Function |
| --- | --- | --- |
| GET | `/healthz` | healthz |

### 2.10 Notification

| Method | Path | Function |
| --- | --- | --- |
| POST | `/api/notif/send` | 카카오 알림톡 발송 (다건) |
| GET | `/api/notif/uploads` | 발송 업로드 단위 리스트 조회 |
| GET | `/api/notif/uploads/{uploadId}/items` | 업로드별 발송 건 리스트 조회 |
| GET | `/api/notif/items/{notificationId}` | 발송 건 상세 조회 |

### 2.11 Guardian Portal

| Method | Path | Function |
| --- | --- | --- |
| GET | `/api/guardian/portal/residents` | 로그인 보호자와 연결된 어르신 목록 조회 |
| GET | `/api/guardian/portal/monthly-programs` | 보호자 시설 월간 프로그램 일정 조회 |
| GET | `/api/guardian/portal/programs` | 월간 일정 미존재 시 프로그램 일별 fallback 조회 |
| GET | `/api/guardian/portal/residents/{residentId}/details` | 어르신 상세(일자별) 목록 조회 |
| GET | `/api/guardian/portal/residents/{residentId}/details/{detailId}` | 어르신 상세 본문 조회 |
| GET | `/api/guardian/portal/residents/{residentId}/details/{detailId}/photos` | 상세 연계 프로그램 사진 조회 (페이징) |
| GET | `/api/guardian/portal/residents/{residentId}/details/{detailId}/photos/{photoId}/url` | 상세 사진 원본 URL 발급 |
| GET | `/api/guardian/portal/residents/{residentId}/photos` | 어르신 프로그램 사진 모아보기 조회 (페이징) |

---

## 3) 상세 스펙

## 3.1 Auth

### 3.1.1 로그인

- Method/Path: `POST /api/auth/login`
- 요청: `LoginRequest`
  - `email`(string, 필수, email)
  - `password`(string, 필수)
- 응답: `200 OK`, body=`"로그인 성공"`
- 헤더: `Set-Cookie`(access_token, refresh_token)
- 주요 실패: `401`(자격 증명 오류), `400`(요청 형식/검증 오류)

### 3.1.2 토큰 재발급

- Method/Path: `POST /api/auth/reissue`
- 요청: 쿠키 `refresh_token`
- 응답: `200 OK`, body=`"토큰 재발급 완료."`
- 헤더: `Set-Cookie`(access_token, refresh_token 재발급)
- 주요 실패: `401`(리프레시 토큰 오류)

### 3.1.3 로그아웃

- Method/Path: `POST /api/auth/logout`
- 요청: 쿠키 `refresh_token`
- 응답: `200 OK`, body=`"로그아웃 성공"`
- 헤더: 토큰 쿠키 만료 처리

## 3.2 User

### 3.2.1 내 정보 조회

- Method/Path: `GET /api/user/me`
- 응답 DTO: `UserInfoResponse`
  - `userId`, `email`, `name`, `nickname`, `profileImageUrl`, `provider(local|kakao)`

### 3.2.2 내 정보 수정

- Method/Path: `PATCH /api/user/me`
- 요청 DTO: `UserInfoRequest.updateUserProfile`
  - `nickname`(string)
- 응답 DTO: `UserInfoResponse`

### 3.2.3 회원 탈퇴

- Method/Path: `DELETE /api/user/me`
- 응답: `200 OK`, body=`"회원 탈퇴가 완료되었습니다."`

## 3.3 Admin

### 3.3.1 시설 계정 생성

- Method/Path: `POST /api/admin/users/facility`
- 헤더: `X-Admin-Api-Key`
- 요청 DTO: `AdminCreateFacilityUserRequest`
  - `email`(필수/email)
  - `name`(필수)
  - `password`(필수, 8~64)
  - `nickname`(선택)
- 응답 DTO(201): `AdminCreateFacilityUserResponse`
  - `userId`, `email`, `name`, `nickname`, `userType(FACILITY)`, `facilityId`
- 부가 효과: 동일 트랜잭션에서 `facility` 행을 함께 생성한다.
  - `facility.user_id` = 생성된 user의 id
  - `facility.name` = 요청 `name`
  - `facility.contact_email` = 요청 `email`
  - `facility.contract_started_at` = 발급 시각(서버 `OffsetDateTime.now()`)
  - 그 외(`contact_phone`, `contract_ended_at`, `send_time`)는 null로 시작하며, 시설 직원이 `/admin/mypage`에서 PATCH `/api/management/facility`로 갱신한다.
- 주요 실패: `401`(API Key 불일치), `409`(중복 계정)

## 3.4 Management

### 3.4.1 보호자 목록 조회

- Method/Path: `GET /api/management/guardians`
- Query: `keyword`(선택)
- 응답: `ApiResponse<GuardianListResponse>`
  - `data.guardians[]`: `guardianId`, `name`, `birthDate`, `phone`, `residentCount`
  - `data.totalCount`

### 3.4.2 보호자 상세 조회

- Method/Path: `GET /api/management/guardians/{guardianId}`
- 응답: `ApiResponse<GuardianDetailResponse>`
  - 상위: `guardianId`, `name`, `birthDate`, `phone`, `residentCount`
  - `residents[]`: `residentId`, `residentName`, `room`, `birthDate`, `admittedAt`, `relationship`, `consentStatus`, `interestTag`

### 3.4.3 어르신 목록 조회

- Method/Path: `GET /api/management/residents`
- Query: `keyword`(선택)
- 응답: `ApiResponse<ResidentListResponse>`
  - `data.residents[]`: `residentId`, `name`, `birthDate`, `room`, `admittedAt`, `dischargedAt`, `guardianCount`
  - `data.totalCount`

### 3.4.4 입소자-보호자 연결 일괄 조회

- Method/Path: `GET /api/management/resident-guardians`
- 응답: `ApiResponse<ResidentGuardianLinkListResponse>`
  - `data.links[]`: `residentId`, `residentName`, `room`, `guardianId`, `guardianName`, `relationship`, `consentStatus`
  - `data.totalCount`
- 동작:
  - 로그인 시설 기준으로 해당 시설의 입소자와 연결된 보호자 링크를 일괄 반환
  - 정렬: `residentId ASC`, `guardianId ASC`

### 3.4.5 어르신 상세 조회

- Method/Path: `GET /api/management/residents/{residentId}`
- 응답: `ApiResponse<ResidentDetailResponse>`
  - 상위: `residentId`, `name`, `birthDate`, `room`, `admittedAt`, `dischargedAt`, `guardianCount`
  - `guardians[]`: `guardianId`, `name`, `birthDate`, `phone`, `relationship`, `consentStatus`, `interestTag`

### 3.4.5-1 관리자 어르신 상세 본문 조회

- Method/Path: `GET /api/management/residents/{residentId}/details/{detailId}`
- 권한: 시설 직원 계정 + 해당 시설 소속 어르신 필수
- 응답: `ApiResponse<GuardianPortalDetailResponse>`
  - `detailId`, `residentId`, `residentName`, `recordDate`
  - `facilityName`, `facilityContactPhone`: 상세를 보낸 시설명과 문의 연락처
  - `currentText`: 승인된 정제 본문(JSON)
  - `rawData`: 원본 건강기록 파싱 데이터(JSON)
  - `programs[]`:
    - `programId`, `targetDate`, `attended`
    - `programRawData`, `participantRawData`

### 3.4.5-2 관리자 상세 연계 프로그램 사진 조회 (페이징)

- Method/Path: `GET /api/management/residents/{residentId}/details/{detailId}/photos?page=0&size=20`
- 권한: 시설 직원 계정 + 해당 시설 소속 어르신 필수
- 응답: `ApiResponse<GuardianPortalPhotoPageResponse>`
  - `detailId`, `page`, `size`, `totalElements`, `totalPages`, `hasNext`
  - `photos[]`: `photoId`, `programId`, `targetDate`, `thumbnailUrl`, `uploadedAt`
- 조회 기준:
  - `detailId(recordDate)` 날짜에 해당 어르신이 `attended=true` 인 프로그램 사진만 반환
  - 정렬: `uploadedAt DESC`, `id DESC`
- 목록 응답은 초기 로딩 속도를 위해 썸네일 URL만 포함한다. 원본 사진 URL은 아래 원본 URL 발급 API로 별도 조회한다.

### 3.4.5-3 관리자 상세 사진 원본 URL 발급

- Method/Path: `GET /api/management/residents/{residentId}/details/{detailId}/photos/{photoId}/url`
- 권한: 시설 직원 계정 + 해당 시설 소속 어르신 필수
- 응답: `ApiResponse<PhotoAccessUrlResponse>`
  - `photoId`, `photoUrl`
- 조회 기준:
  - `detailId(recordDate)` 날짜에 해당 어르신이 `attended=true` 인 프로그램 사진만 허용
  - `photoUrl`은 제한 시간 있는 원본 사진 접근 URL

### 3.4.6 어르신 등록

- Method/Path: `POST /api/management/residents`
- 요청 DTO: `ResidentUpsertRequest`
  - `name`(필수), `birthDate`, `room`, `admittedAt`(필수), `dischargedAt`
- 응답: `ApiResponse<ResidentDetailResponse>`

### 3.4.7 어르신 수정

- Method/Path: `PATCH /api/management/residents/{residentId}`
- 요청 DTO: `ResidentUpsertRequest`
- 응답: `ApiResponse<ResidentDetailResponse>`

### 3.4.8 어르신 삭제

- Method/Path: `DELETE /api/management/residents/{residentId}`
- 응답: `ApiResponse<Void>`

### 3.4.9 보호자 등록

- Method/Path: `POST /api/management/guardians`
- 요청 DTO: `GuardianCreateRequest`
  - `name`(필수), `birthDate`, `phone`(필수), `residentId`, `relationship`
- 응답: `ApiResponse<GuardianDetailResponse>`

### 3.4.10 보호자 수정

- Method/Path: `PATCH /api/management/guardians/{guardianId}`
- 요청 DTO: `GuardianUpdateRequest`
  - `name`(필수), `birthDate`, `phone`(필수)
- 응답: `ApiResponse<GuardianDetailResponse>`

### 3.4.11 보호자 삭제

- Method/Path: `DELETE /api/management/guardians/{guardianId}`
- 응답: `ApiResponse<Void>`

### 3.4.12 보호자 수신 상태 수정

- Method/Path: `PATCH /api/management/residents/{residentId}/guardians/{guardianId}/consent`
- 요청 DTO: `GuardianConsentUpdateRequest`
  - `consentStatus`(필수): `CONSENTED` 또는 `REVOKED`
- 동작:
  - 해당 시설의 어르신-보호자 연결(`resident_guardian`) 1건의 수신 상태를 수정
  - `CONSENTED`면 `consent_given_at=NOW()`, `REVOKED`면 `consent_given_at=NULL`
- 응답: `ApiResponse<ResidentDetailResponse>`
- 주요 실패:
  - `404 RESIDENT_NOT_FOUND`
  - `404 GUARDIAN_NOT_FOUND`
  - `400 INVALID_REQUEST` (연결 없음, 허용되지 않은 상태값)

## 3.5 Records - Draft

### 3.5.1 초안 목록

- Method/Path: `GET /api/records/drafts`
- Query
  - `uploadId` (optional): 특정 돌봄기록 업로드에서 생성·갱신된 DRAFT 초안만 조회한다. 생략하면 시설의 전체 DRAFT 초안을 조회한다.
  - `targetDate` (optional, `YYYY-MM-DD`): 특정 기록일자의 DRAFT 초안만 조회한다. 미리보기/수정 화면에서는 현재 업로드 대상 날짜를 함께 전달해 다른 날짜의 DRAFT가 섞이지 않게 한다.
- 응답: `ApiResponse<ListResponse>`
  - `data.drafts[]`: `draftId`, `residentId`, `residentName`, `previewText`, `approvalStatus`, `updatedAt`
  - `data.totalCount`

### 3.5.2 초안 상세

- Method/Path: `GET /api/records/drafts/{draftId}`
- 응답: `ApiResponse<DetailResponse>`
  - `draftId`, `residentId`, `residentName`, `originalText`, `refinedText`, `approvalStatus`, `recordDate`, `updatedAt`

### 3.5.3 발송 미리보기

- Method/Path: `GET /api/records/drafts/{draftId}/preview`
- 응답: `ApiResponse<PreviewResponse>`
  - `draftId`, `residentId`, `residentName`, `sendText`, `approvalStatus`, `updatedAt`

### 3.5.4 초안 문구 수정

- Method/Path: `PATCH /api/records/drafts/{draftId}/text`
- 요청: `EditTextRequest.refinedText`
- 응답: `ApiResponse<EditResponse>`
  - `draftId`, `refinedText`, `approvalStatus`

### 3.5.5 초안 일괄 승인

- Method/Path: `PATCH /api/records/drafts/approve`
- 요청: `ApproveRequest.draftIds: List<Long>`
- 응답: `ApiResponse<ApproveResponse>`
  - `approvedDraftIds`, `approvedCount`, `approvalStatus`
  - `pendingApprovalId`, `duplicateDetected`, `processed`, `requiresDecision`, `decisionStatus`, `pendingTtlSeconds`
  - `duplicateTargets[]`

### 3.5.6 초안 승인 중복 의사결정

- Method/Path: `POST /api/records/drafts/approve/{pendingApprovalId}/decision`
- 요청: `UploadDuplicateDecisionRequest.decision` (`ACCEPT`/`REJECT`)
- 응답: `ApiResponse<ApproveResponse>`

## 3.6 Records - Upload

### 3.6.1 어르신 기초정보 업로드

- Method/Path: `POST /api/records/uploads/residents`
- Content-Type: `multipart/form-data`
- 요청 파트: `file`(xlsx)
- 응답: `ApiResponse<ResidentBaseUploadResponse>`
  - `uploadId`, `pendingUploadId`, `targetPeriod`
  - `duplicateDetected`, `processed`, `requiresDecision`, `decisionStatus`, `pendingTtlSeconds`
  - `totalRows`, `createdResidentCount`, `existingResidentCount`, `skippedRowCount`

### 3.6.2 어르신 업로드 중복 의사결정

- Method/Path: `POST /api/records/uploads/residents/{pendingUploadId}/decision`
- 요청: `decision` (`ACCEPT`/`REJECT`)
- 응답: `ApiResponse<ResidentBaseUploadResponse>`

### 3.6.3 보호자 기초정보 업로드

- Method/Path: `POST /api/records/uploads/guardians`
- Content-Type: `multipart/form-data`
- 요청 파트: `file`(xlsx)
- 응답: `ApiResponse<GuardianBaseUploadResponse>`
  - `uploadId`, `pendingUploadId`, `targetPeriod`
  - `duplicateDetected`, `processed`, `requiresDecision`, `decisionStatus`, `pendingTtlSeconds`
  - `totalRows`, `totalGuardianSlots`, `createdGuardianCount`, `existingGuardianCount`
  - `linkedFacilityGuardianCount`, `linkedResidentGuardianCount`, `unmatchedResidentCount`, `skippedGuardianSlotCount`

### 3.6.4 보호자 업로드 중복 의사결정

- Method/Path: `POST /api/records/uploads/guardians/{pendingUploadId}/decision`
- 요청: `decision` (`ACCEPT`/`REJECT`)
- 응답: `ApiResponse<GuardianBaseUploadResponse>`

### 3.6.5 건강기록 업로드

- Method/Path: `POST /api/records/uploads/care-records`
- Content-Type: `multipart/form-data`
- 요청 파트: `file`(xlsx)
- 응답: `ApiResponse<CareRecordUploadResponse>`
  - `uploadId`, `pendingUploadId`, `targetPeriod`
  - `duplicateDetected`, `processed`, `requiresDecision`, `decisionStatus`, `pendingTtlSeconds`
  - `totalSheets`, `matchedResidentCount`, `unmatchedResidentCount`
  - `createdRawRecordCount`, `createdRefinedRecordCount`, `publishedItemCount`

### 3.6.6 건강기록 업로드 중복 의사결정

- Method/Path: `POST /api/records/uploads/care-records/{pendingUploadId}/decision`
- 요청: `decision` (`ACCEPT`/`REJECT`)
- 응답: `ApiResponse<CareRecordUploadResponse>`

### 3.6.7 건강기록 업로드 이벤트 구독(SSE)

- Method/Path: `GET /api/records/uploads/care-records/{uploadId}/events`
- 응답 타입: `text/event-stream`
- 성공: `200`
- 특이사항: 구독 대상 없으면 `404`(본문 없음), 클라이언트 중단 시 `204`

## 3.7 Programs - Monthly

### 3.7.1 월간 프로그램 일정 업로드

- Method/Path: `POST /api/records/uploads/monthly-programs`
- Content-Type: `multipart/form-data`
- 요청 파트: `file`(xls/xlsx)
- 응답: `ApiResponse<MonthlyProgramUploadResponse>`
  - `uploadId`, `pendingUploadId`, `targetPeriod`, `monthStartDate`
  - `duplicateDetected`, `processed`, `requiresDecision`, `decisionStatus`, `pendingTtlSeconds`
  - `totalDays`, `parsedProgramCount`, `emptyDayCount`, `monthlyProgramId`
- 동작:
  - `upload_history.kind=MONTHLY_PROGRAM`, `target_period=YYYY-MM` 기준 중복 감지
  - 중복 시 pending 업로드 생성 후 결재 API 대기
  - 수락 또는 신규 업로드 시 `monthly_program(facility_id, month_start_date)`를 upsert
  - `monthly_program.raw_data`에는 프론트 달력 렌더링 가능한 정규화 JSON 저장

### 3.7.2 월간 프로그램 업로드 중복 의사결정

- Method/Path: `POST /api/records/uploads/monthly-programs/{pendingUploadId}/decision`
- 요청: `UploadDuplicateDecisionRequest.decision` (`ACCEPT`/`REJECT`)
- 응답: `ApiResponse<MonthlyProgramUploadResponse>`

### 3.7.3 월간 프로그램 일정 조회

- Method/Path: `GET /api/programs/monthly?month=YYYY-MM`
- 응답: `ApiResponse<MonthlyProgramDetailResponse>`
  - `monthlyProgramId`, `monthStartDate`, `rawData`, `updatedAt`

### 3.7.4 월간 프로그램 일정 수정

- Method/Path: `PATCH /api/programs/monthly/{monthlyProgramId}`
- 요청 바디: `MonthlyProgramUpdateRequest.rawData` (JSON)
- 응답: `ApiResponse<MonthlyProgramDetailResponse>`

### 3.7.5 월간 프로그램 일정 삭제

- Method/Path: `DELETE /api/programs/monthly/{monthlyProgramId}`
- 응답: `ApiResponse<Void>`

## 3.8 OAuth2

### 3.8.1 OAuth2 로그인 시작

- Method/Path: `GET /api/oauth2/authorization/{registrationId}`
- 지원 `registrationId`: `kakao`
- Query(선택): `redirect_uri`
- 동작: OAuth2 인가 페이지로 302 리다이렉트, 내부적으로 인증 요청/redirect URI 쿠키 저장

### 3.8.2 OAuth2 콜백

- Method/Path: `GET /api/oauth2/callback/{registrationId}`
- 동작(성공): access/refresh 쿠키 발급 후 프런트 redirect URI로 302
- 동작(실패): redirect URI에 `error` 쿼리 파라미터를 붙여 302

## 3.9 AI Refiner

### 3.9.1 헬스체크

- Method/Path: `GET /healthz`
- 응답 예시:

```json
{
  "status": "ok",
  "app_name": "ai-refiner",
  "kafka_enabled": false,
  "llm_provider": "gms"
}
```

## 3.10 Notification

### 3.10.1 알림톡 발송

- Method/Path: `POST /api/notif/send`
- 권한: 시설 직원 (JWT 쿠키 인증, `FacilityRepository.findByUserId`로 격리)
- 요청 바디 (`NotifSendRequest`):
  ```json
  { "refinedRecordIds": [101, 102] }
  ```
  - `refinedRecordIds` (list of long, 필수): `ApprovalStatus.APPROVED` 상태인 정제 기록 ID 목록
- 동작:
  - 각 정제 기록의 어르신과 매핑된 보호자 중 `ConsentStatus.CONSENTED`인 보호자에게만 발송
  - 매핑 0건이면 해당 기록은 조용히 스킵 (에러 없음)
  - 보호자별로 `notification` 행 생성 (`status=QUEUED` → 솔라피 호출 후 `SENT`/`FAILED`)
  - 솔라피 호출 자체 실패 시 해당 묶음의 모든 행을 `FAILED`로 마킹
  - `audit_log`에 `action=NOTIF_SEND` 기록
- 응답 (`NotifSendResponse`):
  ```json
  {
    "dispatched": 2,
    "skipped": 0,
    "failed": 0,
    "perRecord": [
      { "refinedRecordId": 101, "residentId": 11, "dispatched": 2, "skipped": 0, "failed": 0 }
    ]
  }
  ```
- 주요 실패:
  - `404 DRAFT_NOT_FOUND` — 시설 격리 실패 또는 존재하지 않는 ID
  - `409 REFINED_RECORD_NOT_APPROVED` — APPROVED가 아닌 기록 포함
  - `403 FORBIDDEN` — 시설 계정이 아님
  - `502 NOTIF_PROVIDER_ERROR` — 솔라피 호출 실패 (행은 FAILED로 기록됨)

### 3.10.2 발송 업로드 단위 리스트 조회

- Method/Path: `GET /api/notif/uploads`
- 권한: 시설 직원
- 응답: `ApiResponse<NotifUploadListResponse>`
  - `data.uploads[]`: `uploadId`, `fileName`, `targetPeriod`, `uploadedAt`
  - `data.uploads[]`: `totalCount`, `sentCount`, `failedCount`, `queuedCount`, `lastSentAt`
  - `data.totalCount`
- 정렬: `uploadedAt DESC`, `uploadId DESC`

### 3.10.3 업로드별 발송 건 리스트 조회

- Method/Path: `GET /api/notif/uploads/{uploadId}/items`
- 권한: 시설 직원
- 응답: `ApiResponse<NotifUploadItemListResponse>`
  - `data.uploadId`
  - `data.items[]`: `notificationId`, `refinedRecordId`, `residentId`, `residentName`
  - `data.items[]`: `guardianId`, `guardianName`, `templateCode`, `targetDate`, `status`
  - `data.items[]`: `sentAt`, `createdAt`, `failReason`
  - `data.totalCount`
- 주요 실패:
  - `404 UPLOAD_NOT_FOUND` — 시설 범위 내 발송 업로드를 찾을 수 없음

### 3.10.4 발송 건 상세 조회

- Method/Path: `GET /api/notif/items/{notificationId}`
- 권한: 시설 직원
- 응답: `ApiResponse<NotifItemDetailResponse>`
  - `notificationId`, `uploadId`, `uploadFileName`
  - `refinedRecordId`, `residentId`, `residentName`
  - `guardianId`, `guardianName`, `templateCode`, `targetDate`
  - `status`, `sentAt`, `createdAt`, `failReason`
  - `sentTextSnapshot`
- 주요 실패:
  - `404 NOTIFICATION_NOT_FOUND` — 시설 범위 내 발송 건을 찾을 수 없음

---

## 3.11 Guardian Portal

### 3.11.1 보호자 연결 어르신 목록 조회

- Method/Path: `GET /api/guardian/portal/residents`
- 권한: 보호자 계정
- 응답: `ApiResponse<GuardianPortalResidentListResponse>`
  - `residents[]`: `residentId`, `facilityId`, `residentName`, `facilityName`, `room`
  - `totalCount`
- 조회 기준:
  - `guardian.user_id = 로그인 사용자`
  - `resident_guardian.consent_status = CONSENTED` 인 연결만 노출

### 3.11.2 어르신 상세 목록 조회

- Method/Path: `GET /api/guardian/portal/residents/{residentId}/details?from=YYYY-MM-DD&to=YYYY-MM-DD`
- 권한: 보호자 계정 + 해당 어르신 연결(`CONSENTED`) 필수
- 응답: `ApiResponse<GuardianPortalDetailListResponse>`
  - `details[]`: `detailId`, `residentId`, `residentName`, `recordDate`, `updatedAt`
  - `totalCount`
- 조회 기준:
  - `refined_record.approval_status = APPROVED`
  - `from`, `to` 미지정 시 전체 기간

### 3.11.3 어르신 상세 본문 조회

- Method/Path: `GET /api/guardian/portal/residents/{residentId}/details/{detailId}`
- 권한: 보호자 계정 + 해당 어르신 연결(`CONSENTED`) 필수
- 응답: `ApiResponse<GuardianPortalDetailResponse>`
  - `detailId`, `residentId`, `residentName`, `recordDate`
  - `facilityName`, `facilityContactPhone`: 상세를 보낸 시설명과 문의 연락처
  - `currentText`: 승인된 정제 본문(JSON)
  - `rawData`: 원본 건강기록 파싱 데이터(JSON)
  - `programs[]`:
    - `programId`, `targetDate`, `attended`
    - `programRawData`, `participantRawData`
- 상세 기준:
  - `detailId`는 `refined_record.id`
  - `detailId`는 `residentId` 소유이면서 `APPROVED` 상태여야 함

### 3.11.4 상세 연계 프로그램 사진 조회 (페이징)

- Method/Path: `GET /api/guardian/portal/residents/{residentId}/details/{detailId}/photos?page=0&size=20`
- 권한: 보호자 계정 + 해당 어르신 연결(`CONSENTED`) 필수
- 응답: `ApiResponse<GuardianPortalPhotoPageResponse>`
  - `detailId`, `page`, `size`, `totalElements`, `totalPages`, `hasNext`
  - `photos[]`: `photoId`, `programId`, `targetDate`, `thumbnailUrl`, `uploadedAt`
- 조회 기준:
  - `detailId(recordDate)` 날짜에
  - 해당 어르신이 `attended=true` 인 프로그램의 `program_photo`만 반환
  - 정렬: `uploadedAt DESC`, `id DESC`
- 페이징 제약:
  - `page >= 0`
  - `1 <= size <= 50`
- 현재 정책:
  - 개인 사진(`personal_photo`)은 조회하지 않음
  - 목록 응답은 초기 로딩 속도를 위해 썸네일 URL만 포함한다. 원본 사진 URL은 아래 원본 URL 발급 API로 별도 조회한다.

### 3.11.4-1 상세 사진 원본 URL 발급

- Method/Path: `GET /api/guardian/portal/residents/{residentId}/details/{detailId}/photos/{photoId}/url?facilityId={facilityId}`
- 권한: 보호자 계정 + 해당 어르신 연결(`CONSENTED`) 필수
- 응답: `ApiResponse<PhotoAccessUrlResponse>`
  - `photoId`, `photoUrl`
- 조회 기준:
  - `detailId(recordDate)` 날짜에 해당 어르신이 `attended=true` 인 프로그램 사진만 허용
  - `photoUrl`은 제한 시간 있는 원본 사진 접근 URL

### 3.11.5 보호자 월간 프로그램 일정 조회

- Method/Path: `GET /api/guardian/portal/monthly-programs?facilityId={facilityId}&month=YYYY-MM`
- 권한: 보호자 계정 + 해당 시설에 연결된(`CONSENTED`) 어르신 존재 필수
- 응답: `ApiResponse<MonthlyProgramDetailResponse>`
  - `monthlyProgramId`, `monthStartDate`, `rawData`, `updatedAt`
- 조회 기준:
  - `monthly_program.facility_id = facilityId`
  - `monthly_program.month_start_date = month + '-01'`
- 주요 실패:
  - `404 UPLOAD_NOT_FOUND` - 해당 월 월간 일정 없음 (프론트 fallback 트리거 용도)
  - `403 FORBIDDEN` - 보호자 계정이 해당 시설 접근 권한 없음

### 3.11.6 보호자 프로그램 일별 fallback 조회

- Method/Path: `GET /api/guardian/portal/programs?facilityId={facilityId}&from=YYYY-MM-DD&to=YYYY-MM-DD`
- 권한: 보호자 계정 + 해당 시설에 연결된(`CONSENTED`) 어르신 존재 필수
- 응답: `ApiResponse<ProgramListResponse>`
  - `programs[]`: `programId`, `targetDate`, `programName`, `programGroup`, `participantCount`, `matchedParticipantCount`, `unmatchedParticipantCount`, `createdAt`
  - `totalCount`
- 조회 기준:
  - `program.facility_id = facilityId`
  - `program.target_date between from and to`

### 3.11.7 어르신 프로그램 사진 모아보기 조회 (페이징)

- Method/Path: `GET /api/guardian/portal/residents/{residentId}/photos?facilityId={facilityId}&page=0&size=50`
- 권한: 보호자 계정 + 해당 어르신 연결(`CONSENTED`) 필수
- 응답: `ApiResponse<GuardianPortalPhotoPageResponse>`
  - `detailId`(resident 단위 조회이므로 `null`), `page`, `size`, `totalElements`, `totalPages`, `hasNext`
  - `photos[]`: `photoId`, `programId`, `targetDate`, `photoUrl`, `thumbnailUrl`, `uploadedAt`
- 조회 기준:
  - `residentId`가 `facilityId` 소속이어야 함
  - 해당 어르신이 `attended=true` 인 프로그램의 `program_photo`만 반환
- 정렬: `uploadedAt DESC`, `id DESC`

---

## 4) 제거 반영 확인

본 문서는 현재 코드 기준으로 업데이트되었으며, 아래 API는 문서에서 제거되었다.

- `GET /api/records/uploads/care-records`
- `GET /api/records/uploads/care-records/{uploadId}`

