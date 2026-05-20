# 백엔드 영역 문서

이 문서는 `backend/` 폴더 위치 안내(WHERE)만 담는다.

- 코드 작성 컨벤션(HOW)은 `.claude/rules/backend.md`에서 다룬다.
- 기능 명세(FR-*)는 `docs/requirements.md`에서 다룬다.

---

## 1. 백엔드 폴더 구조

```text
backend/
├── CLAUDE.md
├── build.gradle
├── settings.gradle
├── gradlew, gradlew.bat
├── Dockerfile
└── src/
    └── main/
        └── java/com/ssafy/k14f207/backend/
            ├── BackendApplication.java
            ├── auth/
            │   ├── controller/
            │   ├── service/
            │   ├── repository/
            │   ├── entity/
            │   ├── dto/
            │   ├── security/
            │   │   └── oauth2/
            │   │       └── user/
            │   └── util/
            ├── global/
            │   ├── common/
            │   ├── config/
            │   ├── exception/
            │   └── response/
            ├── management/        (어르신/보호자 기준 정보만 구현. 프로그램 관리는 현재 records에 위치)
            ├── notif/             # 솔라피 카카오 알림톡 발송 트리거/오케스트레이션/연동.
            │                      # 발송 단위 엔티티 AppNotification은 여전히 records.domain에 위치
            │                      ├── controller/, service/, dto/, config/
            ├── nursing/           # NurseSchedule 엔티티만 존재. API/service/repository는 미구현
            ├── records/           # 돌봄기록 외에 알림(AppNotification),
            │   │                  # 프로그램(Program*), 보호자 포털 조회(GuardianPortal*), 감사로그(AuditLog)도 현재 이 패키지에 함께 존재
            │   ├── controller/
            │   ├── service/
            │   ├── repository/
            │   ├── domain/
            │   └── dto/
            └── user/
                ├── controller/
                ├── service/
                ├── repository/
                ├── entity/
                └── dto/
```

엔티티 패키지명은 도메인에 따라 `entity/`(`auth`, `user`) 또는 `domain/`(`records`)로 다르다. 신규 도메인은 둘 중 도메인 자체에 어울리는 쪽을 선택해 사용한다.

---

## 2. 도메인 위치와 큰 책임 (현재 코드 기준)

| 도메인 | 위치 | 큰 책임 (현재 코드 기준) |
| --- | --- | --- |
| `management` | `com.ssafy.k14f207.backend.management` | 어르신/보호자 기준 정보 관리(`Facility`, `Guardian`, `ResidentGuardian`, `InterestTag`, `ConsentStatus`). 프로그램 관리는 현재 `records`에 있음 |
| `records` | `com.ssafy.k14f207.backend.records` | 돌봄기록 관리, 엑셀 업로드/파싱/매칭, AI 정제 요청 발행과 결과 저장, 직원 검토/편집/승인. **추가로 현재 알림 발송 단위(`AppNotification`/`NotificationStatus`), 프로그램(`Program`, `MonthlyProgram`, `ProgramParticipant`, `ProgramPhoto`, `PersonalPhoto`), 보호자 포털 조회(`GuardianPortalController`, `GuardianPortalService`), 감사 로그(`AuditLog`, `AuditActorType`)가 같은 패키지에 위치** |
| `nursing` | `com.ssafy.k14f207.backend.nursing` | `NurseSchedule` 엔티티만 존재. 간호사 근무 일정/라운딩 일정 API, service, repository는 미구현 |
| `auth` | `com.ssafy.k14f207.backend.auth` | 시설 계정 인증, 보호자 카카오 OAuth2 인증, JWT/Refresh Token, 권한 격리 기준 |
| `notif` | `com.ssafy.k14f207.backend.notif` | 솔라피 카카오 알림톡 발송 트리거(`POST /api/notif/send`), 오케스트레이션, 솔라피 HTTP 연동/HMAC 인증, 알림톡 변수 조립. 발송 단위 엔티티는 여전히 `records.domain.AppNotification`이며 `notif` 서비스가 생성/상태 전이를 담당. 예약 발송/콜백 웹훅/재시도는 미구현 |
| `user` | `com.ssafy.k14f207.backend.user` | 시설 직원 사용자 계정 정보 관리 |
| `global` | `com.ssafy.k14f207.backend.global` | 공통 응답/예외, Security 공통 설정, Kafka 공통 설정, 보존·파기 공통 기준. 감사 로그 엔티티는 현재 `records.domain.AuditLog`에 위치 |

---

## 3. 도메인 간 의존 방향

| 도메인 | 의존하는 도메인 | 비고 |
| --- | --- | --- |
| `auth` | `management` | 인증된 보호자가 매핑되는 보호자 정보 사용 |
| `notif` | `management`, `records` | 발송 대상 필터링, 승인된 알림 내용 사용 |
| `records` | `management`, `auth`, `global` | 어르신/보호자/프로그램 기준 정보, 보호자 포털 조회 인증 컨텍스트, Kafka(ai-refiner 연동) |
| `nursing` | `auth`, `management` | 시설 직원 권한 검증, 일정 대상 기준 정보 |
| `management` | (없음) | 다른 도메인이 참조하는 기준 데이터 보유 |
| `user` | (없음) | 시설 직원 계정 관리만 담당 |
| `global` | (없음) | 다른 도메인이 사용하는 공통 인프라만 제공 |

`global`에는 도메인 비즈니스 로직을 두지 않으며, `management`는 가장 기준이 되는 도메인이다.

현재 구현 단계에서는 `notif`/`management`(프로그램)/`portal`(보호자 포털 조회)/`global`(감사 로그) 책임 일부가 `records` 패키지 안에 함께 위치하므로, 작업 시 실제 클래스 위치는 §2 비고를 참고한다.

---

## 4. 작업 유형별 진입 패키지 (현재 코드 기준)

| 작업 유형 | 진입 패키지 |
| --- | --- |
| 어르신 / 보호자 기준 정보 관리 | `management` |
| 프로그램 관리 | `records` (현재 `Program*`이 records에 있음) |
| 돌봄기록 / 엑셀 업로드·파싱 / AI 정제 요청 / 초안 편집·승인 | `records` |
| 간호사 근무 일정 / 간호사 라운딩 일정 | `nursing` (`NurseSchedule` 엔티티만 존재, API/service/repository는 미구현) |
| 시설 로그인 / 보호자 카카오 OAuth2 / JWT / Refresh Token / 권한 격리 | `auth` |
| 시설 직원 사용자 계정 | `user` |
| 알림톡 발송 트리거 / 솔라피 연동 / 발송 오케스트레이션 | `notif` (발송 단위 엔티티 `AppNotification`은 `records.domain`) |
| 예약 발송 / 발송 이력 조회 / 재발송 | (미구현 — 추가 시 `notif`) |
| 보호자 상세페이지 / 상세 조회 / 보호자 접근 검증 | `records` (현재 `GuardianPortalController`/`GuardianPortalService`가 records에 있음) |
| 공통 응답 / 예외 처리 / SecurityConfig / Kafka 공통 설정 / 보존·파기 | `global` |
| 감사 로그 | `records` (현재 `AuditLog`/`AuditActorType`이 records에 있음) |
| DB 스키마 참고 SQL 확인 | `../docs/sql/schema.sql` |

여러 도메인이 얽힌 작업은 §3 의존 방향 표를 함께 참고한다.

---

## 5. 작성하지 않을 내용

- `.claude/rules/backend.md`에 정리된 코드 컨벤션
- `docs/requirements.md`에 정리된 기능 명세 (FR-*)
- 도메인 내부의 상세 정책/주의사항 (코드와 요구사항이 출처)
- 진행 중인 기능 메모
- 개발 히스토리

---

## 6. 수정 기준

이 문서는 다음 경우에만 수정한다.

- 백엔드 폴더 구조가 바뀔 때
- 새 도메인이 추가되거나 기존 도메인이 분리/통합될 때
- 도메인 간 의존 방향이 바뀔 때
- 작업 유형별 진입 패키지가 바뀔 때
