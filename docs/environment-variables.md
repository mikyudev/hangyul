# 환경변수 컨벤션

## 진실의 원본은 `.env.example`

새 환경변수가 필요하면 **반드시 `.env.example`에도 추가**하고 PR에 포함하세요.

- `.env.example`에 없으면 → 다른 개발자/Jenkins가 변수 누락으로 부팅 실패
- `application.yaml`이나 `docker-compose.yml`에서 새 변수 참조 시 → `.env.example` 동시 갱신 필수

## 환경별 파일

| 파일 | 용도 | git 추적 |
|---|---|---|
| `.env.example` | 변수 목록·기본값 템플릿 | ✅ |
| `.env.local` | 개발자 본인 PC | ❌ |
| `.env.dev` | EC2 #1 (Jenkins Credential 보관) | ❌ |
| `.env.prod` | EC2 #2 (서버에 직접 보관) | ❌ |

`.gitignore`로 `.env.example`을 제외한 모든 `.env*` 파일이 차단됩니다.

## 변수명 컨벤션

- 모두 `UPPER_SNAKE_CASE`
- Spring Boot 표준 변수는 그대로 사용 (`SPRING_DATASOURCE_*`, `SPRING_DATA_REDIS_*`)
- 도메인별 prefix:
  - `POSTGRES_*` — DB 컨테이너 초기화용
  - `KAFKA_*` — Kafka 관련
  - `OAUTH2_*` — 카카오 로그인
  - `LLM_*`, `GMS_*` — ai-refiner
  - `APP_*` — 애플리케이션 정책

## 환경변수 자동 매핑

`.env`에서 `POSTGRES_*`, `REDIS_PASSWORD`만 정의하면 `docker-compose.yml`에서 자동으로 `SPRING_DATASOURCE_*`, `SPRING_DATA_REDIS_*`로 변환되어 backend 컨테이너에 전달됩니다.

```yaml
# docker-compose.yml의 backend 서비스
backend:
  environment:
    SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/${POSTGRES_DB}
    SPRING_DATASOURCE_USERNAME: ${POSTGRES_USER}
    SPRING_DATASOURCE_PASSWORD: ${POSTGRES_PASSWORD}
    SPRING_DATA_REDIS_PASSWORD: ${REDIS_PASSWORD}
```

따라서 `.env.local`/`.env.dev`/`.env.prod`에 `SPRING_DATASOURCE_*`를 별도로 적을 필요 없습니다.

## Kafka 접속 주소 (Dual Listener)

Kafka 컨테이너는 두 개의 리스너를 노출합니다.

| 어디서 | 접속 주소 |
|---|---|
| 컨테이너 안 (Backend, ai-refiner) | `kafka:9092` |
| 호스트 (IDE에서 직접 실행하는 Backend) | `localhost:29092` |

### 설정 가이드

**컨테이너로 띄울 때** (`.env.local`, `.env.dev`, `.env.prod`):
KAFKA_BOOTSTRAP_SERVERS=kafka:9092

**IDE에서 직접 실행할 때** (개발자 본인의 IntelliJ Run Configuration 등):
KAFKA_BOOTSTRAP_SERVERS=localhost:29092

## 환경별 다른 값들

같은 변수라도 환경에 따라 값이 다릅니다.

| 변수 | local | dev (EC2 #1) | prod (EC2 #2) |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `local` | `dev` | `prod` |
| `OAUTH2_REDIRECT_URI` | `http://localhost:8080/api/oauth2/callback/kakao` | `https://k14f207.p.ssafy.io/api/oauth2/callback/kakao` | `https://hangyul.site/api/oauth2/callback/kakao` |
| `APP_ENV` | `local` | `dev` | `prod` |
| `LOG_LEVEL` | `DEBUG` | `INFO` | `INFO` |
| `VITE_MODE` | `development` | `development` | `production` |
| 비밀번호류 | 임의 약한 값 OK | 강한 값 | 매우 강한 값 |

## 변수 목록

### Global

| 변수 | 설명 |
|---|---|
| `TZ` | 시간대 (`Asia/Seoul` 고정) |

### Spring Boot

| 변수 | 설명 |
|---|---|
| `SPRING_PROFILES_ACTIVE` | Spring 프로파일 (`local`/`dev`/`prod`) |
| `SPRING_JPA_HIBERNATE_DDL_AUTO` | Hibernate DDL mode (`validate`/`update`) |
| `SPRING_JPA_SHOW_SQL` | Print SQL to backend logs (`true`/`false`) |
| `SPRING_JPA_FORMAT_SQL` | Pretty-print Hibernate SQL logs (`true`/`false`) |

### PostgreSQL

| 변수 | 설명 |
|---|---|
| `POSTGRES_DB` | DB 이름 (`appdb`) |
| `POSTGRES_USER` | DB 사용자명 |
| `POSTGRES_PASSWORD` | DB 비밀번호 |

### Redis

| 변수 | 설명 |
|---|---|
| `REDIS_PASSWORD` | Redis 비밀번호 |

### JWT / Auth

| 변수 | 설명 |
|---|---|
| `TOKEN_SECRET` | JWT 서명용 시크릿 (64자 이상 권장) |
| `TOKEN_TTL` | JWT 만료 시간 (밀리초) |
| `COOKIE_SAME_SITE` | 쿠키 SameSite 정책 (`Lax`/`None`) |

### Kakao OAuth2

| 변수 | 설명 |
|---|---|
| `OAUTH2_CLIENT_ID` | 카카오 앱 REST API 키 |
| `OAUTH2_CLIENT_SECRET` | 카카오 앱 시크릿 |
| `OAUTH2_REDIRECT_URI` | 카카오 콜백 URI (환경별 다름) |

### Admin

| 변수 | 설명 |
|---|---|
| `APP_ADMIN_API_KEY` | 관리자 API 호출용 키 |

### Kafka

| 변수 | 설명 |
|---|---|
| `KAFKA_ENABLED` | Kafka 사용 여부 (`true`/`false`) |
| `KAFKA_BOOTSTRAP_SERVERS` | Kafka 브로커 주소 |
| `REQUEST_TOPIC` | 요청 토픽 이름 (`refine-request`) |
| `RESULT_TOPIC` | 결과 토픽 이름 (`refine-result`) |
| `KAFKA_CONSUMER_GROUP` | Backend 컨슈머 그룹 |
| `CONSUMER_GROUP` | ai-refiner 컨슈머 그룹 |
| `KAFKA_AUTO_OFFSET_RESET` | 컨슈머 시작 위치 (`earliest`/`latest`) |

### FastAPI ai-refiner

| 변수 | 설명 |
|---|---|
| `APP_ENV` | 환경 (`local`/`dev`/`prod`) |
| `APP_NAME` | 앱 이름 |
| `LOG_LEVEL` | 로깅 레벨 |
| `LLM_PROVIDER` | LLM 제공자 (`gms`) |
| `LLM_MODEL` | LLM 모델명 |
| `GMS_BASE_URL` | SSAFY GMS API 엔드포인트 |
| `GMS_KEY` | SSAFY GMS 발급키 |
| `LLM_TIMEOUT_SECONDS` | LLM 호출 타임아웃 |
| `LLM_MAX_RETRIES` | 재시도 횟수 |
| `LLM_RETRY_BACKOFF_SECONDS` | 재시도 간격 |

### Vite (frontend)

| 변수 | 설명 |
|---|---|
| `VITE_MODE` | Vite 빌드 모드 |

## 보안 정책

### 비밀값 관리 원칙

- 비밀값을 채팅·메일·문서에 평문으로 보내지 않기
- `.env.dev`는 Jenkins Credential의 Secret File로만 보관
- `.env.prod`는 EC2 #2의 `~/S14P31F207/.env.prod`에만 존재
- 두 파일 모두 권한 `600` (소유자만 읽기/쓰기)
- 비밀값 회전 정책:
  - 노출 의심 시 즉시 회전
  - prod 비밀번호는 분기마다 회전 권장

### 회전이 필요할 때 영향도

| 변수 | 회전 시 영향 |
|---|---|
| `POSTGRES_PASSWORD` | 컨테이너 재기동 + 볼륨 정리 필요 |
| `REDIS_PASSWORD` | 컨테이너 재기동 |
| `TOKEN_SECRET` | 모든 사용자 강제 재로그인 |
| `OAUTH2_CLIENT_SECRET` | 카카오 개발자 페이지에서 재발급 |
| `APP_ADMIN_API_KEY` | 관리자 API 호출하는 모든 클라이언트 갱신 |
| `GMS_KEY` | ai-refiner LLM 호출 차질 |

### `.env.dev` 갱신 절차

1. 로컬에서 `.env.dev` 작성/수정
2. Jenkins UI: **Manage Jenkins → Credentials → System → Global → `env-dev`** → **Update credential**
3. 새 파일 업로드 → Save
4. 다음 develop 빌드부터 새 값 적용 (즉시 반영하려면 develop에 빈 commit push)

### `.env.prod` 갱신 절차

1. EC2 #2 SSH 접속
2. `nano ~/S14P31F207/.env.prod` 직접 편집
3. `chmod 600 ~/S14P31F207/.env.prod` 권한 재확인
4. 수동 재배포:
```bash
   cd ~/S14P31F207
   docker compose --env-file .env.prod \
     -f docker-compose.yml -f docker-compose.prod.yml \
     up -d --build
```
