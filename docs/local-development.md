# 로컬 개발 환경

## 사전 요구사항

- Docker Desktop (Windows/Mac) 또는 Docker Engine (Linux)
- Git
- 본인 역할에 맞춰:
  - **Backend 개발자**: JDK 21, IntelliJ IDEA
  - **Frontend 개발자**: Node.js 22+
  - **ai-refiner 개발자**: Python 3.11 (선택, 컨테이너로 띄울 수도 있음)

## 1. 환경변수 설정

`.env.example`을 복사해서 본인 PC용 `.env.local` 만들기:

```bash
cp .env.example .env.local
```

`.env.local`을 열어서 본인이 채워야 할 값들을 입력하세요.

**개발자 본인이 채워야 할 값**:
- `POSTGRES_PASSWORD`, `REDIS_PASSWORD`: 임의 문자열
- `TOKEN_SECRET`: 64자 이상 임의 문자열
- `OAUTH2_CLIENT_ID`, `OAUTH2_CLIENT_SECRET`: 카카오 개발자 페이지에서 발급
- `OAUTH2_REDIRECT_URI`: `http://localhost:8080/api/oauth2/callback/kakao`
- `GMS_KEY`: SSAFY GMS 발급키
- `APP_ADMIN_API_KEY`: 임의 강한 문자열

⚠️ `.env.local`은 git에 커밋되지 않습니다 (`.gitignore`에 포함). 비밀값을 안전하게 관리하세요.

자세한 변수 설명은 [환경변수 컨벤션](./environment-variables.md) 참고.

## 2. 시나리오별 실행

본인 역할에 따라 띄우는 컨테이너가 달라요.

### 시나리오 A: Backend 개발 (IDE에서 Spring 실행)

DB, Redis, Kafka, ai-refiner는 컨테이너로 띄우고, Backend는 IntelliJ에서 직접 실행.

```bash
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.local.yml \
  up -d postgres redis kafka ai-refiner
```

IntelliJ Run Configuration의 환경변수 (또는 `.env.local`에서 IDE용으로 덮어쓰기):

| 변수 | 값 |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/appdb` |
| `SPRING_DATA_REDIS_HOST` | `localhost` |
| `KAFKA_BOOTSTRAP_SERVERS` | `localhost:29092` |

> Kafka는 dual listener 설정으로 컨테이너 안과 호스트가 다른 포트를 씁니다. IDE는 `localhost:29092`로 접속.

### 시나리오 B: Frontend 개발 (npm run dev)

Backend도 컨테이너로 띄우고, Frontend만 Vite dev 서버로 실행.

```bash
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.local.yml \
  up -d postgres redis kafka ai-refiner backend
```

다른 터미널:

```bash
cd frontend
npm install
npm run dev
```

Vite는 기본적으로 `http://localhost:5173`에서 동작. API 호출은 `http://localhost:8081/api`로 보내거나 Vite proxy 설정 활용.

### 시나리오 C: 통합 동작 확인

dev 환경과 동일하게 모든 컨테이너 띄움 (디버깅 또는 통합 테스트용).

```bash
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.dev.yml \
  up -d --build
```

접속:
- 전체 (Nginx 경유): http://localhost
- Backend 직접: http://localhost:8081
- ai-refiner: http://localhost:18000
- Kafka: localhost:29092
- PostgreSQL: localhost:5432
- Redis: localhost:6379

## 3. 종료

```bash
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.local.yml \
  down
```

볼륨까지 완전히 삭제 (⚠️ DB 데이터 삭제):

```bash
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.local.yml \
  down -v
```

## 자주 쓰는 명령어

### 상태 확인

```bash
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.local.yml ps
```

### 로그 확인

```bash
docker logs app-backend --tail 50 -f
docker logs app-ai-refiner --tail 50 -f
docker logs app-kafka --tail 50 -f
```

### 컨테이너 내부 접속

```bash
docker exec -it app-postgres psql -U appuser -d appdb
docker exec -it app-redis redis-cli -a $REDIS_PASSWORD
```

### 컨테이너 재시작 (코드 변경 후)

```bash
# 특정 서비스만
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.local.yml \
  up -d --build backend

# 전체
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.local.yml \
  up -d --build
```

## 트러블슈팅

### Backend가 PostgreSQL에 연결 실패

PostgreSQL 비밀번호 변경 후에는 볼륨 삭제 필요:
```bash
docker compose down -v
```

### 포트 충돌 (`port is already allocated`)

호스트에서 이미 같은 포트를 사용 중. 충돌하는 서비스 끄거나 재부팅.
```bash
docker ps  # 어떤 컨테이너가 포트 점유 중인지 확인
```

### IDE에서 Kafka 연결 실패

`KAFKA_BOOTSTRAP_SERVERS=localhost:29092` 사용했는지 확인. `kafka:9092`는 컨테이너 안에서만 동작.

### npm install 에러

Node 버전 차이일 수 있음. `node --version` 확인 후 22.x로 맞추기.

### 카카오 OAuth 로그인 실패

카카오 개발자 페이지의 redirect URI 등록 화면에 `http://localhost:8080/api/oauth2/callback/kakao`가 포함돼있는지 확인.