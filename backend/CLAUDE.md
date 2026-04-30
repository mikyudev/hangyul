# 백엔드 영역 문서

이 문서는 `backend/` 폴더 전체 구조와 도메인별 `CLAUDE.md` 네비게이션을 정리한다.
Spring Boot 공통 개발 규칙은 `.claude/rules/backend.md`에서 다루며, 도메인별 상세는 각 도메인 `CLAUDE.md`에서 다룬다.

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
            ├── management/
            │   └── CLAUDE.md
            ├── records/
            │   └── CLAUDE.md
            ├── nursing/
            │   └── CLAUDE.md
            ├── auth/
            │   └── CLAUDE.md
            ├── notif/
            │   └── CLAUDE.md
            ├── portal/
            │   └── CLAUDE.md
            └── global/
                └── CLAUDE.md
```

---

## 2. 도메인 위치와 역할 요약

| 도메인 | 위치 | 큰 책임 |
| --- | --- | --- |
| `management` | `com.ssafy.k14f207.backend.management` | 어르신/보호자/프로그램 관리, 보호자 수신 정책, 계정 매핑에 필요한 기준 정보 관리 |
| `records` | `com.ssafy.k14f207.backend.records` | 돌봄기록 관리, 엑셀 업로드/파싱/매칭, AI 정제 요청 발행과 결과 저장, 직원 검토/편집/승인 |
| `nursing` | `com.ssafy.k14f207.backend.nursing` | 간호사 근무 일정 관리, 간호사 라운딩 일정 관리 |
| `auth` | `com.ssafy.k14f207.backend.auth` | 시설 계정 인증, 보호자 카카오 OAuth2 인증, JWT/Refresh Token, 권한 격리 기준 |
| `notif` | `com.ssafy.k14f207.backend.notif` | 카카오 비즈 알림톡 발송, 예약 발송, 발송 이력 관리, 재발송 |
| `portal` | `com.ssafy.k14f207.backend.portal` | 보호자 상세페이지 API, 보호자 접근 검증, 보호자 노출 데이터 제어 |
| `global` | `com.ssafy.k14f207.backend.global` | 공통 응답/예외, Security 공통 설정, Kafka 공통 설정, 감사 로그/보존·파기 공통 기준 |

도메인 간 관계와 상세 책임은 각 도메인의 `CLAUDE.md`에서 다룬다.

---

## 3. 개발 방식 (레이어드 아키텍처)

백엔드는 Controller-Service-Repository 패턴의 레이어드 아키텍처를 따른다.
모든 도메인은 아래 계층 분리 원칙을 동일하게 적용한다.

공통 어노테이션 규칙:

- DTO/엔티티 클래스에는 `@NoArgsConstructor`, `@Getter`를 필수로 둔다.
- DTO/엔티티 클래스에는 `@Setter`를 사용하지 않는다. 필드는 `final`로 두거나, 빌더/생성자(`@Builder`, `@AllArgsConstructor`)로 초기화한다.
- 엔티티 상태 변경은 setter가 아니라 의도가 드러나는 update 메서드(예: `updateOAuth2Profile`)로 노출한다.
- 예외: `@ConfigurationProperties`로 yml 값을 바인딩받는 Java Bean 클래스는 Spring 바인딩을 위해 `@Setter`를 유지한다. 이 경우 클래스 위에 사용 사유 주석을 남긴다.

### 3-1. DTO

- 클라이언트와 송수신되는 HTTP body 데이터를 표현한다.
- 요청 DTO와 응답 DTO를 명시적으로 분리한다.

RequestDto의 `toEntity`:

- 파라미터는 없거나, 연관된 엔티티(들)만 받는다.
- 반환형은 엔티티이며 `return 엔티티.builder()...` 형태로 생성한다. 이를 위해 엔티티 클래스에 빌더 생성자를 둔다.
- `@RequestBody`로 인해 이미 메모리에 데이터를 가지고 있는 요청 DTO 자신을 Entity로 변환하는 메서드이다.

ResponseDto의 `from`:

- 파라미터는 엔티티(들)이다.
- 반환형은 ResponseDto이며 `return 응답Dto.builder()...` 형태로 생성한다. 이를 위해 응답 DTO 클래스에 빌더 생성자를 둔다.
- `from`은 ResponseDto 클래스에 위치하고 `static`으로 둔다. 모든 쓰레드가 공유하는 stateless 메서드이므로 필드를 사용하지 않는다.
- 반대로 `toEntity`는 요청 DTO 자신의 필드를 사용하므로 `static`으로 두지 않는다.

### 3-2. Domain (Entity)

- 엔티티와 연관관계를 정의한다.
- 빌더는 `private`으로 정의한다.
- 도메인 단위의 비즈니스 로직(상태 변경 등)을 정의한다.

### 3-3. Controller

- 클라이언트와의 송수신만 담당한다.
- 요청에서 DTO, 헤더, 쿼리 파라미터, 경로 변수 등을 추출하여 Service에 전달한다.
- 비즈니스 로직과 예외 응답 변환은 Controller에 두지 않는다.

### 3-4. Service

- Repository를 통해 엔티티를 사용하여 비즈니스 트랜잭션을 처리한다.
- 도메인의 비즈니스 로직을 호출하여 상태 변경을 위임한다.
- 트랜잭션 경계를 보장한다.

CRUD 처리 원칙({받은 정보} = DTO, 헤더, 쿼리 파라미터, 경로 변수 등):

- C(Create): {받은 정보}를 토대로 `toEntity`로 Entity를 생성한 후 Repository에 insert를 위임한다. (DB에 없는 새 데이터이므로 `toEntity` 사용)
- R(Read): {받은 정보}를 토대로 Repository에서 Entity를 조회한 후 `from`으로 ResponseDto를 만들어 전달한다. (응답은 DTO로만 노출)
- U(Update): {받은 정보}를 토대로 Repository에서 Entity를 조회한 후 변경 감지(dirty checking)로 갱신한다.
- D(Delete): {받은 정보}를 토대로 Repository에서 Entity를 조회한 후 Repository에 delete를 위임한다.

### 3-5. Repository

- DB 작업만 담당한다.
- 한 Repository는 한 엔티티를 책임진다.

### 3-6. Exception

- 규칙 위반 시 던지는 사용자 정의 예외 클래스를 정의한다. 예외는 ResponseStatus(또는 그에 대응하는 코드) 별로 처리한다.
- 전역 컨트롤러 예외 처리(`@RestControllerAdvice`)에서 예외를 일관된 응답 형식으로 변환한다.
- Service는 예외를 던지기만 하며, Controller에는 예외 응답을 위한 별도의 코드가 필요 없다.

---

## 4. 작업 유형별 도메인 문서 참조 기준

백엔드 작업 시 항상 이 문서를 먼저 확인한 후, 아래 기준에 맞는 도메인 문서를 추가로 확인한다.

| 작업 유형 | 참조 문서 |
| --- | --- |
| 어르신 / 보호자 / 프로그램 관리 | `management/CLAUDE.md` |
| 돌봄기록 / 엑셀 업로드·파싱 / AI 정제 요청 / 초안 편집·승인 | `records/CLAUDE.md` |
| 간호사 근무 일정 / 간호사 라운딩 일정 | `nursing/CLAUDE.md` |
| 시설 로그인 / 보호자 카카오 OAuth2 / JWT / Refresh Token / 권한 격리 | `auth/CLAUDE.md` |
| 알림톡 발송 / 예약 발송 / 발송 이력 / 재발송 | `notif/CLAUDE.md` |
| 보호자 상세페이지 / 상세 조회 / 보호자 접근 검증 | `portal/CLAUDE.md` |
| 공통 응답 / 예외 처리 / SecurityConfig / Kafka 공통 설정 / 감사 로그 / 보존·파기 | `global/CLAUDE.md` |
| DB 스키마 참고 SQL 확인 | `../docs/sql/schema.sql` |

여러 도메인이 얽힌 작업은 관련 도메인 문서를 함께 확인한다.

---

## 5. 도메인 추가/이동 시 기준

- 새 도메인이 추가될 때 이 문서의 폴더 구조와 도메인 위치 표를 갱신한다.
- 도메인이 이동되거나 분리되면 위치 표와 작업 유형 참조 기준을 함께 갱신한다.
- 새 도메인 폴더에는 반드시 `CLAUDE.md`를 둔다.
- 도메인 분리 후 더 이상 사용되지 않는 위치를 표에서 제거한다.

---

## 6. 작성하지 않을 내용

이 문서에는 다음 내용을 적지 않는다.

- `.claude/rules/backend.md`에 정리된 Spring Boot 공통 개발 규칙과 중복되는 내용
- 특정 API 구현 방식
- 특정 도메인의 상세 정책
- 진행 중인 기능 메모
- 개발 히스토리

---

## 7. 수정 기준

이 문서는 다음 경우에만 수정한다.

- 백엔드 도메인 구조가 바뀔 때
- 새 도메인이 추가되거나 기존 도메인이 분리/통합될 때
- 작업 유형별 참조 기준이 바뀔 때
- 레이어드 아키텍처 적용 방식(계층 책임, DTO/Entity 변환 규칙, 예외 처리 방식)에 대한 합의가 바뀔 때
