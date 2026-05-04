# API 명세서

본 문서는 `backend/`(Spring Boot)와 `ai-refiner/`(FastAPI)에 현재 구현된 모든 HTTP API를 정리한다.

---

## 공통 사항

### 응답 래퍼 `ApiResponse<T>`

대부분의 backend 엔드포인트는 다음 형식으로 응답을 감싼다.

```json
{
  "status": 200,
  "message": "조회 성공",
  "data": { ... }
}
```

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| status | int | HTTP 상태 코드와 동일 |
| message | string | 사람이 읽는 메시지 |
| data | T \| null | 페이로드. 실패 시 null |

예외:
- `auth` 도메인 엔드포인트는 평문 문자열을 반환한다 (예: `"로그인 성공"`).
- `AdminUserController`는 `ApiResponse` 래핑 없이 DTO를 직접 반환한다.

### 인증 방식

| 방식 | 적용 위치 | 헤더 / 쿠키 |
| --- | --- | --- |
| JWT | `@CurrentUser UserPrincipal` 가 붙은 모든 API | `Authorization: Bearer <accessToken>` |
| Refresh Token Cookie | `/api/auth/reissue`, `/api/auth/logout` | `Cookie: refresh_token=<token>` |
| Admin API Key | `/api/admin/users/**` | `X-Admin-Api-Key: <key>` |

### 공통 에러 응답 (`GlobalExceptionHandler`)

| 예외 | HTTP Status | 응답 형식 |
| --- | --- | --- |
| `BadRequestException` | 400 | 평문 문자열 (예외 메시지) |
| `UnauthorizedException` | 401 | 평문 문자열 |
| `DuplicateResourceException` | 409 | 평문 문자열 |
| `BusinessException` | ErrorCode.status | `ApiResponse<Void>` |
| `HttpMessageNotReadableException` | 400 | `ApiResponse<Void>` (`잘못된 요청입니다.`) |
| `AuthenticationException` | 401 | `ApiResponse<Void>` (`이메일 또는 비밀번호가 올바르지 않습니다.`) |
| `Exception` (그 외) | 500 | `ApiResponse<Void>` (`서버 내부 오류가 발생했습니다.`) |
| `AsyncRequestNotUsableException` | 204 | (SSE 클라이언트 종료 시) |

`ErrorCode` 정의:

| 코드 | Status | 메시지 |
| --- | --- | --- |
| INVALID_REQUEST | 400 | 잘못된 요청입니다. |
| UNAUTHORIZED | 401 | 인증 정보가 올바르지 않습니다. |
| INVALID_CREDENTIALS | 401 | 이메일 또는 비밀번호가 올바르지 않습니다. |
| FORBIDDEN | 403 | 접근 권한이 없습니다. |
| DRAFT_NOT_FOUND | 404 | 초안을 찾을 수 없습니다. |
| DRAFT_NOT_EDITABLE | 409 | 초안 상태에서만 수정할 수 있습니다. |
| DRAFT_NOT_APPROVABLE | 409 | 초안 상태에서만 승인할 수 있습니다. |
| INTERNAL_SERVER_ERROR | 500 | 서버 내부 오류가 발생했습니다. |

---

## 1. Backend (Spring Boot)

### 1.1 Auth — 인증

#### 1.1.1 시설 직원 로그인

- **API Path**: `/api/auth/login`
- **HTTP Method**: POST
- **한줄 설명**: 시설 직원 이메일/비밀번호 로그인. 운영자가 발급한 계정만 사용 가능.
- **요청 헤더**: `Content-Type: application/json`
- **요청 바디**:

| 필드 | 타입 | 필수 | 제약 |
| --- | --- | --- | --- |
| email | string | Y | `@NotBlank`, `@Email` |
| password | string | Y | `@NotBlank` |

- **응답 HTTP Status**: 200 / 401(`INVALID_CREDENTIALS`) / 400(검증 실패)
- **응답 헤더**: `Set-Cookie: access_token=...; HttpOnly`, `Set-Cookie: refresh_token=...; HttpOnly`
- **응답 바디**: 평문 문자열 `"로그인 성공"`

#### 1.1.2 액세스 토큰 재발급

- **API Path**: `/api/auth/reissue`
- **HTTP Method**: POST
- **한줄 설명**: refresh_token 쿠키로 access_token / refresh_token을 재발급한다.
- **요청 헤더**: `Cookie: refresh_token=<token>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200 / 401(refresh token 검증 실패)
- **응답 헤더**: `Set-Cookie: access_token=... (30분)`, `Set-Cookie: refresh_token=... (14일)`
- **응답 바디**: 평문 문자열 `"토큰 재발급 완료."`

#### 1.1.3 로그아웃

- **API Path**: `/api/auth/logout`
- **HTTP Method**: POST
- **한줄 설명**: refresh_token을 무효화하고 토큰 쿠키를 제거한다.
- **요청 헤더**: `Cookie: refresh_token=<token>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200
- **응답 헤더**: `Set-Cookie` (access_token / refresh_token 만료 처리)
- **응답 바디**: 평문 문자열 `"로그아웃 성공"`

---

### 1.2 User — 내 정보

#### 1.2.1 내 정보 조회

- **API Path**: `/api/user/me`
- **HTTP Method**: GET
- **한줄 설명**: 현재 로그인한 사용자의 프로필을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200 / 401
- **응답 헤더**: 없음
- **응답 바디**: `UserInfoResponse` (래핑 없음)

| 필드 | 타입 |
| --- | --- |
| userId | Long |
| email | string |
| name | string |
| nickname | string |
| profileImageUrl | string |
| provider | AuthProvider (enum: `local`, `kakao` 등) |

#### 1.2.2 닉네임 수정

- **API Path**: `/api/user/me`
- **HTTP Method**: PATCH
- **한줄 설명**: 닉네임을 수정한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`, `Content-Type: application/json`
- **요청 바디**:

| 필드 | 타입 | 필수 |
| --- | --- | --- |
| nickname | string | Y |

- **응답 HTTP Status**: 200 / 401
- **응답 헤더**: 없음
- **응답 바디**: `UserInfoResponse` (1.2.1과 동일)

#### 1.2.3 회원 탈퇴

- **API Path**: `/api/user/me`
- **HTTP Method**: DELETE
- **한줄 설명**: 현재 사용자를 탈퇴 처리한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200 / 401
- **응답 헤더**: 없음
- **응답 바디**: 평문 문자열 `"회원 탈퇴가 완료되었습니다."`

---

### 1.3 Admin / Users — 시설 직원 계정 발급

#### 1.3.1 시설 직원 계정 발급

- **API Path**: `/api/admin/users/facility`
- **HTTP Method**: POST
- **한줄 설명**: 운영자가 시설에 전달할 시설 직원 계정(이메일/비밀번호)을 발급한다. JWT 인증 대상이 아니며 API Key로 보호된다.
- **요청 헤더**: `X-Admin-Api-Key: <key>` (필수), `Content-Type: application/json`
- **요청 바디**:

| 필드 | 타입 | 필수 | 제약 |
| --- | --- | --- | --- |
| email | string | Y | `@NotBlank`, `@Email` |
| name | string | Y | `@NotBlank` |
| password | string | Y | `@NotBlank`, `@Size(min=8, max=64)` |
| nickname | string | N | |

- **응답 HTTP Status**: 201 / 401(API Key 불일치) / 409(이메일 중복) / 400(검증 실패)
- **응답 헤더**: 없음
- **응답 바디**: `AdminCreateFacilityUserResponse` (래핑 없음)

| 필드 | 타입 |
| --- | --- |
| userId | Long |
| email | string |
| name | string |
| nickname | string |
| userType | UserType (enum: `FACILITY` 등) |

---

### 1.4 Records — 돌봄기록 업로드

#### 1.4.1 업로드 이력 목록

- **API Path**: `/api/records/uploads/care-records`
- **HTTP Method**: GET
- **한줄 설명**: 시설의 돌봄기록 엑셀 업로드 이력 목록을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200 / 401
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<CareRecordUploadHistoryListResponse>`

```
data:
  uploads: [
    {
      fileName: string,
      status: string,           // UploadStatus enum name
      targetPeriod: string,     // 예: "2025-04"
      residentCount: int,
      uploadedAt: string        // ISO 8601
    }
  ]
  totalCount: int
```

#### 1.4.2 업로드 상세

- **API Path**: `/api/records/uploads/care-records/{uploadId}`
- **HTTP Method**: GET
- **한줄 설명**: 특정 업로드 이력의 상세 정보를 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **Path Variable**: `uploadId` (Long)
- **응답 HTTP Status**: 200 / 401 / 404
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<CareRecordUploadDetailResponse>`

```
data:
  fileName: string
  status: string
  targetPeriod: string
  residentCount: int
  uploadedAt: string
```

#### 1.4.3 업로드 처리 이벤트 SSE 구독

- **API Path**: `/api/records/uploads/care-records/{uploadId}/events`
- **HTTP Method**: GET
- **한줄 설명**: 특정 업로드의 비동기 처리 진행 상황을 Server-Sent Events 스트림으로 받는다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`, `Accept: text/event-stream`
- **요청 바디**: 없음
- **Path Variable**: `uploadId` (Long)
- **응답 HTTP Status**: 200 (스트림) / 401 / 404 / 204(클라이언트 disconnect)
- **응답 헤더**: `Content-Type: text/event-stream`
- **응답 바디**: SSE 이벤트 스트림 (`SseEmitter`). 이벤트 페이로드는 처리 단계별 상태/결과를 전달.

#### 1.4.4 돌봄기록 엑셀 업로드

- **API Path**: `/api/records/uploads/care-records`
- **HTTP Method**: POST
- **한줄 설명**: 돌봄기록 엑셀 파일을 업로드하여 정제 파이프라인을 시작한다. 동일 기간 중복 시 `approveDuplicate=true`로 재요청해야 처리된다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`, `Content-Type: multipart/form-data`
- **요청 바디** (multipart):

| 파트/파라미터 | 위치 | 타입 | 필수 |
| --- | --- | --- | --- |
| file | `@RequestPart` | binary (xlsx) | Y |
| approveDuplicate | `@RequestParam` (query) | boolean | N (기본 false) |

- **응답 HTTP Status**: 200 / 400(파일 형식 오류) / 401 / 409(중복 미승인 케이스는 200으로 `processed=false`)
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<CareRecordUploadResponse>`

```
data:
  uploadId: Long
  targetPeriod: string
  duplicateDetected: boolean
  approvedDuplicate: boolean
  processed: boolean
  totalSheets: int
  matchedResidentCount: int
  unmatchedResidentCount: int
  createdRawRecordCount: int
  createdRefinedRecordCount: int
  publishedItemCount: int
```

---

### 1.5 Records — 초안(Drafts)

#### 1.5.1 초안 목록 조회

- **API Path**: `/api/records/drafts`
- **HTTP Method**: GET
- **한줄 설명**: 시설 직원 검토 대기/완료 초안 목록을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200 / 401
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<ListResponse>`

```
data:
  drafts: [
    {
      draftId: Long,
      residentId: Long,
      residentName: string,
      previewText: string,
      approvalStatus: string,  // ApprovalStatus enum name
      updatedAt: string        // ISO 8601
    }
  ]
  totalCount: int
```

#### 1.5.2 초안 상세 조회

- **API Path**: `/api/records/drafts/{draftId}`
- **HTTP Method**: GET
- **한줄 설명**: 초안의 원문/정제문 등 상세 내용을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **Path Variable**: `draftId` (Long)
- **응답 HTTP Status**: 200 / 401 / 404(`DRAFT_NOT_FOUND`)
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<DetailResponse>`

```
data:
  draftId: Long
  residentId: Long
  residentName: string
  originalText: string
  refinedText: string
  approvalStatus: string
  recordDate: string
  updatedAt: string
```

#### 1.5.3 초안 발송 미리보기

- **API Path**: `/api/records/drafts/{draftId}/preview`
- **HTTP Method**: GET
- **한줄 설명**: 보호자에게 발송될 알림톡 본문 미리보기를 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **Path Variable**: `draftId` (Long)
- **응답 HTTP Status**: 200 / 401 / 404
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<PreviewResponse>`

```
data:
  draftId: Long
  residentId: Long
  residentName: string
  sendText: string
  approvalStatus: string
  updatedAt: string
```

#### 1.5.4 초안 문구 수정

- **API Path**: `/api/records/drafts/{draftId}/text`
- **HTTP Method**: PATCH
- **한줄 설명**: 초안의 정제문(refinedText)을 수정한다. `DRAFT` 상태에서만 가능.
- **요청 헤더**: `Authorization: Bearer <accessToken>`, `Content-Type: application/json`
- **요청 바디**:

| 필드 | 타입 | 필수 |
| --- | --- | --- |
| refinedText | string | Y |

- **Path Variable**: `draftId` (Long)
- **응답 HTTP Status**: 200 / 401 / 404 / 409(`DRAFT_NOT_EDITABLE`)
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<EditResponse>`

```
data:
  draftId: Long
  refinedText: string
  approvalStatus: string
```

#### 1.5.5 초안 일괄 승인

- **API Path**: `/api/records/drafts/approve`
- **HTTP Method**: PATCH
- **한줄 설명**: 여러 초안을 일괄 승인 상태로 전환한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`, `Content-Type: application/json`
- **요청 바디**:

| 필드 | 타입 | 필수 |
| --- | --- | --- |
| draftIds | List\<Long\> | Y |

- **응답 HTTP Status**: 200 / 401 / 404 / 409(`DRAFT_NOT_APPROVABLE`)
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<ApproveResponse>`

```
data:
  approvedDraftIds: [Long, ...]
  approvedCount: int
  approvalStatus: "APPROVED"
```

---

### 1.6 Management — 어르신/보호자 조회

#### 1.6.1 어르신 목록 조회

- **API Path**: `/api/management/residents`
- **HTTP Method**: GET
- **한줄 설명**: 현재 로그인한 시설 계정 기준 어르신 목록을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200 / 401 / 403
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<ResidentListResponse>`

```
data:
  residents: [
    {
      residentId: Long
      name: string
      birthDate: string | null      // YYYY-MM-DD
      room: string | null
      admittedAt: string            // YYYY-MM-DD
      dischargedAt: string | null   // YYYY-MM-DD
      guardianCount: int
    }
  ]
  totalCount: int
```

#### 1.6.2 어르신 상세 조회

- **API Path**: `/api/management/residents/{residentId}`
- **HTTP Method**: GET
- **한줄 설명**: 특정 어르신 1명의 기본 정보와 연결된 보호자 목록을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **Path Variable**: `residentId` (Long)
- **응답 HTTP Status**: 200 / 401 / 403 / 404(`RESIDENT_NOT_FOUND`)
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<ResidentDetailResponse>`

```
data:
  residentId: Long
  name: string
  birthDate: string | null
  room: string | null
  admittedAt: string
  dischargedAt: string | null
  guardians: [
    {
      guardianId: Long
      name: string
      birthDate: string | null
      phone: string
      relationship: string | null
      consentStatus: string         // CONSENTED | REVOKED | PENDING | MATCHING_FAILED
      interestTag: string | null    // HIGH | NORMAL | LOW
    }
  ]
  guardianCount: int
```

#### 1.6.3 보호자 목록 조회

- **API Path**: `/api/management/guardians`
- **HTTP Method**: GET
- **한줄 설명**: 현재 로그인한 시설 계정 기준 보호자 목록을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **응답 HTTP Status**: 200 / 401 / 403
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<GuardianListResponse>`

```
data:
  guardians: [
    {
      guardianId: Long
      name: string
      birthDate: string | null
      phone: string
      residentCount: int
    }
  ]
  totalCount: int
```

#### 1.6.4 보호자 상세 조회

- **API Path**: `/api/management/guardians/{guardianId}`
- **HTTP Method**: GET
- **한줄 설명**: 특정 보호자 1명의 기본 정보와 연결된 어르신 목록을 조회한다.
- **요청 헤더**: `Authorization: Bearer <accessToken>`
- **요청 바디**: 없음
- **Path Variable**: `guardianId` (Long)
- **응답 HTTP Status**: 200 / 401 / 403 / 404(`GUARDIAN_NOT_FOUND`)
- **응답 헤더**: 없음
- **응답 바디**: `ApiResponse<GuardianDetailResponse>`

```
data:
  guardianId: Long
  name: string
  birthDate: string | null
  phone: string
  residents: [
    {
      residentId: Long
      residentName: string
      room: string | null
      relationship: string | null
      consentStatus: string         // CONSENTED | REVOKED | PENDING | MATCHING_FAILED
      interestTag: string | null    // HIGH | NORMAL | LOW
    }
  ]
  residentCount: int
```

---

## 2. AI Refiner (FastAPI)

본 서비스는 Kafka 워커가 본체이며, 외부에 노출되는 HTTP API는 헬스체크 1건뿐이다.

### 2.1 헬스체크

- **API Path**: `/healthz`
- **HTTP Method**: GET
- **한줄 설명**: 워커의 헬스 상태와 주요 설정값을 반환한다.
- **요청 헤더**: 없음
- **요청 바디**: 없음
- **응답 HTTP Status**: 200
- **응답 헤더**: `Content-Type: application/json`
- **응답 바디**:

```json
{
  "status": "ok",
  "app_name": "ai-refiner",
  "kafka_enabled": false,
  "llm_provider": "gms"
}
```

| 필드 | 타입 |
| --- | --- |
| status | string (`"ok"` 고정) |
| app_name | string (config) |
| kafka_enabled | boolean (config) |
| llm_provider | string (config: `gms` / `mock` 등) |

### 2.2 (참고) Kafka 메시지 스키마

`ai-refiner`의 실 운영 인터페이스는 Kafka이며 HTTP는 헬스체크에 한정된다. 메시지 스키마는 다음과 같다.

#### 정제 요청 토픽 (기본명: `refine-request`) — backend → ai-refiner

`RefineRequestEnvelope`:

| 필드 | 타입 | 필수 | 비고 |
| --- | --- | --- | --- |
| request_id | string | Y | 추적용 식별자 |
| items | RefineRequestItem[] | Y | |

`RefineRequestItem`:

| 필드 | 타입 | 필수 |
| --- | --- | --- |
| raw_record_id | int | Y |
| facility_id | int | Y |
| upload_id | int | Y |
| resident_id | int | Y |
| record_date | string | Y |
| raw_data | object | Y |

#### 정제 결과 토픽 (기본명: `refine-result`) — ai-refiner → backend

`RefineResultEnvelope`:

| 필드 | 타입 | 필수 |
| --- | --- | --- |
| request_id | string | Y |
| upload_id | int | Y |
| items | RefineResultItem[] | Y |

`RefineResultItem`:

| 필드 | 타입 | 필수 | 비고 |
| --- | --- | --- | --- |
| raw_record_id | int | Y | |
| status | enum | Y | `SUCCEEDED` \| `FAILED` |
| special_notes | object \| null | N | physicalSupport / cognitiveCommunication / healthNursing / functionalRecovery |
| failure_reason | string \| null | N | FAILED 시 사유 |
| processed_at | datetime | Y | |
