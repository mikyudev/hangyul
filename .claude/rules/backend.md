# 백엔드 공통 개발 규칙

이 문서는 팀원과 AI Agent가 함께 따르는 Spring Boot 3.5.13 / Java 21 기준 백엔드 공통 개발 규칙(HOW)이다.
백엔드 폴더 위치 안내(WHERE)는 `backend/CLAUDE.md`, 기능 명세는 `docs/requirements.md`에서 다룬다.
도메인별 책임이나 진행 중 작업 메모는 이 문서에 적지 않는다.

---

## 1. 기술 기준

| 항목 | 기준 |
| --- | --- |
| Framework | Spring Boot 3.5.13 |
| Language | Java 21 |
| Build | Gradle (Groovy) |
| Security | Spring Security 6 |
| Database | PostgreSQL 18 |
| Cache | Redis 8.6.2 |
| Messaging | Kafka |

---

## 2. 패키지/계층 구조

- 도메인은 비즈니스 영역 기준으로 분리한다 (`management`, `records`, `nursing`, `auth`, `notif`, `portal`, `user`, `global`).
- 각 도메인 내부는 일반적으로 `controller`, `service`, `repository`, `domain`(또는 `entity`), `dto`로 계층을 분리한다.
- 도메인 간 직접 호출은 가능하면 서비스 계층에서 인터페이스 형태로 다룬다.
- 도메인 코드(데이터/비즈니스 로직)를 `global`에 두지 않는다.
- 한 도메인의 엔티티를 다른 도메인이 참조해야 하는 경우 책임 경계를 검토한 뒤 사용한다.

백엔드는 Controller-Service-Repository 패턴의 레이어드 아키텍처를 따른다. 모든 도메인은 아래 계층 분리 원칙을 동일하게 적용한다.

---

## 3. 도메인 클래스 어노테이션 공통 규칙

- DTO/엔티티 클래스에는 `@NoArgsConstructor`, `@Getter`를 필수로 둔다.
- DTO/엔티티 클래스에는 `@Setter`를 사용하지 않는다. 필드는 `final`로 두거나, 빌더/생성자(`@Builder`, `@AllArgsConstructor`)로 초기화한다.
- 엔티티 상태 변경은 setter가 아니라 의도가 드러나는 update 메서드(예: `updateOAuth2Profile`)로 노출한다.
- 예외: `@ConfigurationProperties`로 yml 값을 바인딩받는 Java Bean 클래스는 Spring 바인딩을 위해 `@Setter`를 유지한다. 이 경우 클래스 위에 사용 사유 주석을 남긴다.

---

## 4. Controller 규칙

- 클라이언트와의 송수신만 담당한다. 비즈니스 로직과 예외 응답 변환은 두지 않는다.
- 요청에서 DTO, 헤더, 쿼리 파라미터, 경로 변수 등을 추출하여 Service에 전달한다.
- 요청 검증은 DTO에 명시한다.
- URL은 일관된 명명 규칙을 사용한다 (소문자, 케밥 케이스, 복수형 리소스 명).
- 응답은 공통 응답 형식을 사용한다.
- 인증/인가는 Spring Security 설정과 메서드 보안 어노테이션을 함께 사용해 명확히 한다.
- 로그인이 필요한 컨트롤러 메서드는 매개변수에 `@CurrentUser UserPrincipal userPrincipal`을 선언해 인증된 사용자 정보를 받는다. 이 객체를 컨트롤러 안에서 직접 검증/가공하지 않고, 그대로 Service에 전달한다.

---

## 5. Service 규칙

- Service는 비즈니스 트랜잭션 단위를 담당한다.
- Repository를 통해 엔티티를 사용하여 비즈니스 트랜잭션을 처리하고, 도메인의 비즈니스 로직을 호출하여 상태 변경을 위임한다.
- 트랜잭션이 필요한 작업에는 `@Transactional`을 명시한다. 읽기 전용 메서드는 `@Transactional(readOnly = true)`를 사용한다.
- Service 메서드 내부에서 외부 시스템(Kafka, 외부 API)과 DB를 동시에 다룰 때 트랜잭션 경계와 메시지 발행 시점을 분리해서 다룬다.
- 다른 도메인의 Service에 의존할 때는 도메인 책임 경계를 침범하지 않는 범위에서 호출한다.
- 컨트롤러에서 전달받은 `UserPrincipal`로부터 `getId()`를 사용해 Repository를 통해 User 엔티티를 조회한 뒤, 본인 데이터 여부/권한 등 비즈니스 검증을 Service 계층에서 수행한다.
- `UserPrincipal`만으로 충분한 단순 조회의 경우에도 권한 격리(보호자/시설 직원 구분 등) 검증은 Service에서 명시적으로 수행한다.

CRUD 처리 원칙({받은 정보} = DTO, 헤더, 쿼리 파라미터, 경로 변수 등):

- C(Create): {받은 정보}를 토대로 `toEntity`로 Entity를 생성한 후 Repository에 insert를 위임한다. (DB에 없는 새 데이터이므로 `toEntity` 사용)
- R(Read): {받은 정보}를 토대로 Repository에서 Entity를 조회한 후 `from`으로 ResponseDto를 만들어 전달한다. (응답은 DTO로만 노출)
- U(Update): {받은 정보}를 토대로 Repository에서 Entity를 조회한 후 변경 감지(dirty checking)로 갱신한다.
- D(Delete): {받은 정보}를 토대로 Repository에서 Entity를 조회한 후 Repository에 delete를 위임한다.

---

## 6. Repository 규칙

- Spring Data JPA Repository를 우선 사용한다.
- DB 작업만 담당한다.
- 복잡한 조회는 명확한 메서드명을 가진 쿼리 메서드 또는 명시적인 JPQL/Native Query로 작성한다.
- 한 Repository는 한 엔티티를 책임진다.
- 엔티티 식별자 외부 노출 시 도메인 정책에 따라 가공한다.

---

## 7. Domain (Entity) 규칙

- 엔티티와 연관관계를 정의한다.
- 빌더는 `private`으로 정의한다.
- 도메인 단위의 비즈니스 로직(상태 변경 등)을 정의한다.
- 상태 변경은 setter가 아니라 의도가 드러나는 update 메서드로만 노출한다 (§3 참조).

---

## 8. DTO 규칙

- 클라이언트와 송수신되는 HTTP body 데이터를 표현한다.
- 요청 DTO와 응답 DTO를 명시적으로 분리한다.
- 엔티티를 그대로 응답으로 반환하지 않는다.
- DTO 변환은 도메인 또는 서비스 계층에서 수행한다.
- 보호자에게 응답되는 DTO는 노출 가능한 필드만 포함하도록 별도 정의한다.

RequestDto의 `toEntity`:

- 파라미터는 없거나, 연관된 엔티티(들)만 받는다.
- 반환형은 엔티티이며 `return 엔티티.builder()...` 형태로 생성한다. 이를 위해 엔티티 클래스에 빌더 생성자를 둔다.
- `@RequestBody`로 인해 이미 메모리에 데이터를 가지고 있는 요청 DTO 자신을 Entity로 변환하는 메서드이다.
- 요청 DTO 자신의 필드를 사용하므로 `static`으로 두지 않는다.

ResponseDto의 `from`:

- 파라미터는 엔티티(들)이다.
- 반환형은 ResponseDto이며 `return 응답Dto.builder()...` 형태로 생성한다. 이를 위해 응답 DTO 클래스에 빌더 생성자를 둔다.
- `from`은 ResponseDto 클래스에 위치하고 `static`으로 둔다. 모든 쓰레드가 공유하는 stateless 메서드이므로 필드를 사용하지 않는다.

---

## 9. 트랜잭션과 예외 처리

- 비즈니스 예외와 시스템 예외를 구분해 처리한다.
- 비즈니스 예외는 도메인이 정의한 사용자 정의 예외 클래스를 사용한다. 예외는 ResponseStatus(또는 그에 대응하는 코드) 별로 처리한다.
- 컨트롤러 응답은 공통 예외 처리(`@RestControllerAdvice`)에서 일관된 응답 형식으로 변환한다.
- Service는 예외를 던지기만 하며, Controller에는 예외 응답을 위한 별도의 코드가 필요 없다.
- 트랜잭션 롤백 정책을 명확히 한다 (체크 예외 포함 여부, 비즈니스 예외 처리 정책).
- 예외 메시지에 민감정보(개인정보, 토큰 등)를 포함하지 않는다.

---

## 10. PostgreSQL 사용 규칙

- 테이블명과 컬럼명은 `snake_case`를 사용한다. 테이블명은 단수형으로 작성한다.
- 인덱스가 필요한 조회는 마이그레이션 또는 스키마 정의에 인덱스를 명시한다.
- 마이그레이션 도구를 사용하는 경우 변경 내용을 코드로 관리한다.

---

## 11. Redis 사용 규칙

- 키 네이밍 규칙을 일관되게 유지한다 (`도메인:기능:식별자` 등).
- TTL을 명시적으로 설정한다.
- 민감정보를 평문으로 저장하지 않는다.

---

## 12. Kafka 사용 규칙

- 토픽명, 메시지 스키마, 헤더 규칙은 도메인 간 합의된 형식을 따른다.
- Producer는 발행 실패 시 처리 정책(재시도/실패 기록)을 명확히 한다.
- Consumer는 멱등성을 가정하지 않을 때 중복 처리 방지를 명시한다.
- 메시지 페이로드에 불필요한 민감정보를 담지 않는다.
- Kafka 메시지 처리 실패가 전체 비즈니스 흐름을 즉시 중단시키지 않도록 도메인별 정책에 따라 처리한다.

---

## 13. 인증/인가 공통 규칙

- 인증된 사용자 정보는 SecurityContext를 통해 일관된 방식으로 접근한다.
- 인증된 사용자 식별은 컨트롤러 매개변수의 `@CurrentUser UserPrincipal userPrincipal`을 통해 받는다. `SecurityContextHolder`를 컨트롤러/서비스에서 직접 호출하지 않는다.
- User 엔티티는 컨트롤러가 보관하지 않으며, Service가 `UserPrincipal.getId()`로 Repository에서 매번 조회한다.
- 보호자 권한과 시설 직원 권한은 명확히 분리한다.
- 보호자는 본인과 연결된 어르신 데이터만 조회할 수 있도록 검증한다.
- 권한 검증은 화면 단에 의존하지 않고 API 단에서 반드시 수행한다.

---

## 14. 로깅 규칙

- 로그 레벨을 의미에 맞게 사용한다 (`DEBUG`, `INFO`, `WARN`, `ERROR`).
- 사용자 식별 정보를 로그에 그대로 남기지 않는다.
- 외부 API 호출 결과와 Kafka 메시지 처리 결과는 추적 가능한 단위로 기록한다.
- 감사 로그는 별도 정책에 따라 처리하며 일반 로그와 혼용하지 않는다.

---

## 15. 테스트 규칙

- Service 계층은 단위 테스트로 비즈니스 규칙을 검증한다.
- Repository는 실제 DB 또는 임베디드 환경에서 검증한다.
- 외부 API 연동 테스트는 외부 호출을 격리할 수 있는 방식으로 구성한다.

---

## 16. 작성하지 않을 내용

이 문서에는 다음 내용을 적지 않는다.

- 특정 도메인의 상세 기능 설명
- 특정 API의 세부 구현 방식
- 진행 중인 기능 메모
- 개인 작업 기록
- 개발 히스토리

---

## 17. 수정 기준

이 문서는 다음 경우에만 수정한다.

- 백엔드 공통 컨벤션이 바뀔 때
- 사용 기술 스택의 주요 버전이 바뀔 때
- 공통 응답/예외/Kafka/Security 처리 방식의 합의가 바뀔 때
- 레이어드 아키텍처 적용 방식(계층 책임, DTO/Entity 변환 규칙, 예외 처리 방식)에 대한 합의가 바뀔 때
