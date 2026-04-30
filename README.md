# k14f207

## 프로젝트 구조

```
k14f207/
├── backend/              # Spring Boot (Java 21 + Gradle)
├── frontend/             # React + Vite
├── nginx/conf.d/         # Nginx 리버스 프록시 설정
├── docker-compose.yml         # 공통 설정
├── docker-compose.dev.yml     # 개발 환경 오버라이드
├── docker-compose.prod.yml    # 운영 환경 오버라이드
└── .env.example               # 환경변수 템플릿
```

## 사전 요구사항

- Docker Desktop (Windows/Mac) 또는 Docker Engine (Linux)
- Git

로컬 개발 시 추가로 필요:
- JDK 21 (Backend 빌드·IDE용)
- Node.js 22+ (Frontend 빌드·IDE용)

## 환경변수 설정

루트 디렉토리의 `.env.example`을 참고해서 환경별 `.env` 파일을 생성하세요.

```bash
# 개발용
cp .env.example .env.dev

# 운영용
cp .env.example .env.prod
```

생성한 `.env.dev`, `.env.prod` 파일을 열어서 비밀번호·JWT Secret 등을 실제 값으로 변경하세요.

> ⚠️ `.env.dev`, `.env.prod`는 `.gitignore`에 포함되어 있어 커밋되지 않습니다. **절대 커밋 금지.**

### 환경변수 설명

| 변수 | 설명 |
|---|---|
| `POSTGRES_DB` | 애플리케이션용 DB 이름 |
| `POSTGRES_USER` | 애플리케이션용 DB 사용자명 (superuser로 생성) |
| `POSTGRES_PASSWORD` | 애플리케이션용 DB 사용자 비밀번호 |
| `REDIS_PASSWORD` | Redis 비밀번호 |
| `SPRING_PROFILES_ACTIVE` | Spring Boot 프로파일 (`dev` / `prod`) |
| `JWT_SECRET` | JWT 서명용 시크릿 키 (최소 32자 이상 랜덤 문자열 권장) |
| `VITE_MODE` | Vite 빌드 모드 (`production` / `development`) |

## 실행 방법

### 개발 환경 (dev)

```bash
docker compose --env-file .env.dev \
  -f docker-compose.yml -f docker-compose.dev.yml \
  up -d --build
```

접속:
- 전체 (Nginx 경유): http://localhost
- Backend 직접: http://localhost:8081
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

### 운영 환경 (prod)

```bash
docker compose --env-file .env.prod \
  -f docker-compose.yml -f docker-compose.prod.yml \
  up -d --build
```

접속:
- 전체 (Nginx 경유): http://localhost

> prod에서는 Backend/PostgreSQL/Redis가 외부에 노출되지 않습니다. 내부 네트워크로만 접근 가능.

### 상태 확인

```bash
docker compose --env-file .env.dev \
  -f docker-compose.yml -f docker-compose.dev.yml ps
```

### 로그 확인

```bash
docker logs app-backend --tail 50 -f
docker logs app-frontend --tail 50 -f
docker logs app-nginx --tail 50 -f
```

### 종료

```bash
docker compose --env-file .env.dev \
  -f docker-compose.yml -f docker-compose.dev.yml down
```

볼륨까지 완전히 삭제하려면 `-v` 플래그 추가 (⚠️ DB 데이터 삭제됨):

```bash
docker compose --env-file .env.dev \
  -f docker-compose.yml -f docker-compose.dev.yml down -v
```

## 아키텍처

```
[사용자]
   ↓ :80
[Nginx] ─┬─ /     → [Frontend] (React 빌드 산출물 서빙)
         └─ /api  → [Backend :8080] ─┬─ [PostgreSQL :5432]
                                      └─ [Redis :6379]
```

- Frontend: Vite 빌드 → Nginx 컨테이너에서 정적 파일 서빙
- Backend: Spring Boot (내부 8080)
- Nginx (루트): 리버스 프록시 및 외부 진입점
- 모든 서비스는 `app-network` 브리지 네트워크에서 통신

## 포트 정리

| 포트 | 용도 |
|---|---|
| 80 | Nginx (외부 진입점) |
| 8081 | Backend 직접 접근 (dev only) |
| 5432 | PostgreSQL 직접 접근 (dev only) |
| 6379 | Redis 직접 접근 (dev only) |
| 8080 | Backend 내부 포트 (호스트 노출 X) |

## 트러블슈팅

**Backend가 PostgreSQL에 연결 실패**
- PostgreSQL이 완전히 기동되기 전에 Backend가 붙으려 할 수 있음. `docker compose restart backend`로 재시도.
- PostgreSQL 비밀번호 변경 후에는 볼륨 삭제 필요: `docker compose down -v`

**포트 충돌 에러 (`port is already allocated`)**
- 호스트에서 이미 같은 포트를 사용 중. `docker ps`로 확인 후 충돌하는 컨테이너 종료.

**npm ci 에러**
- 로컬 Node 버전과 Docker 내부 Node 버전 차이로 `package-lock.json`이 안 맞을 수 있음. Dockerfile에서 `npm install` 사용 중.

## 모니터링

EC2 #1에 Prometheus + Grafana 모니터링 스택이 별도 Docker Compose로 운영됩니다.

### 접속 정보

| 서비스 | URL | 용도 |
|---|---|---|
| Grafana | http://k14f207.p.ssafy.io:3000 | 대시보드 시각화 |
| Prometheus | http://k14f207.p.ssafy.io:9090 | 메트릭 수집/쿼리 |

### 수집 대상

| Exporter | 수집 대상 | 주요 메트릭 |
|---|---|---|
| node_exporter | EC2 호스트 시스템 | CPU, 메모리, 디스크, 네트워크 |
| cAdvisor | Docker 컨테이너 | 컨테이너별 CPU, 메모리, 상태 |

### 대시보드 목록

| 이름 | Grafana ID | 용도 |
|---|---|---|
| Node Exporter Full | 1860 | EC2 호스트 모니터링 |
| cAdvisor Exporter | 19792 | Docker 컨테이너 모니터링 |

### 구동/종료

모니터링은 앱 스택과 독립적으로 EC2에서 직접 관리합니다.

```bash
# 구동
cd ~/monitoring
docker compose up -d

# 종료
cd ~/monitoring
docker compose down

# 상태 확인
docker compose ps
```

### 파일 구조

```
~/monitoring/
├── docker-compose.yml
├── .env
├── prometheus/
│   └── prometheus.yml
└── grafana/
    └── provisioning/
        └── datasources/
            └── prometheus.yml
```

### 주의사항

- 모니터링 스택은 앱 배포(Jenkins)와 무관하게 24/7 상시 가동합니다.
- `.env` 파일에 Grafana 관리자 계정이 있으니 외부 노출 금지.
- Grafana 볼륨(`grafana_data`) 삭제 시 대시보드 설정 초기화됩니다.
- EC2 #2(prod) 추가 시 prometheus.yml에 scrape 대상 추가 필요.
