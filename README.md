# 한결

요양기관의 돌봄 기록을 보호자가 이해하기 쉬운 안부로 바꾸고, 직원 검토 후 카카오 알림톡과 보호자 포털로 전달하는 서비스입니다.

SSAFY 14기 자율 프로젝트 `S14P31F207`입니다.

## 한눈에 보기

| 영역 | 설명 |
| --- | --- |
| 관리자 서비스 | 시설 직원이 어르신·보호자 기준 정보, 돌봄 기록 업로드, AI 정제 결과 검토, 알림톡 발송을 관리합니다. |
| 보호자 서비스 | 보호자가 인증 후 연결된 어르신의 돌봄 상세, 프로그램, 사진, 기록을 확인합니다. |
| AI 정제 워커 | 업로드된 돌봄 기록 원문을 Kafka로 받아 보호자용 문장으로 정제합니다. |
| 배포/운영 | Docker Compose, Nginx, Jenkins, Prometheus, Grafana 기반으로 dev/prod 환경을 운영합니다. |

## 주요 흐름

```text
요양기관 기록 업로드
→ 어르신별 기록 파싱 및 매칭
→ AI 보호자용 문장 정제
→ 시설 직원 검토·편집·승인
→ 카카오 알림톡 발송
→ 보호자 포털 상세 조회
```

## 빠른 시작

처음 실행하는 경우 [로컬 개발 환경 가이드](./docs/local-development.md)를 먼저 확인하세요.

```bash
cp .env.example .env.local
```

통합 실행:

```bash
docker compose --env-file .env.local \
  -f docker-compose.yml -f docker-compose.dev.yml \
  up -d --build
```

접속:

| 대상 | 주소 |
| --- | --- |
| Frontend, Nginx 경유 | `http://localhost` |
| Backend 직접 접근 | `http://localhost:8081` |
| AI Refiner | `http://localhost:18000` |
| Kafka | `localhost:29092` |
| PostgreSQL | `localhost:5432` |
| Redis | `localhost:6379` |

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| Frontend | React 18.3.1, Vite 6.4.2, TypeScript, Tailwind CSS 4 |
| Backend | Spring Boot 3.5.13, Java 21, Spring Security, Spring Data JPA, Spring Kafka |
| AI Refiner | FastAPI 0.115.0, Python 3.11, Pydantic 2, aiokafka |
| Storage | PostgreSQL, Redis, AWS S3 |
| Messaging | Apache Kafka, Solapi Kakao AlimTalk |
| Infra | Docker Compose, Nginx, Let's Encrypt, Jenkins |
| Monitoring | Prometheus, Grafana, node_exporter, cAdvisor |

## 프로젝트 구조

```text
S14P31F207/
├── frontend/                 # React 기반 관리자·보호자 화면
├── backend/                  # Spring Boot API 서버
├── ai-refiner/               # FastAPI 기반 AI 정제 워커
├── docs/                     # 개발·운영·API 문서
├── exec/                     # 포팅 매뉴얼, 외부 서비스, 시연 산출물
├── db/                       # DB 마이그레이션/초기화 자료
├── nginx/                    # Nginx 리버스 프록시 설정
├── monitoring/               # Prometheus/Grafana 구성
├── docker-compose*.yml       # local/dev/prod/test Compose 구성
├── Jenkinsfile               # Jenkins CI/CD 파이프라인
├── AGENTS.md                 # Codex 작업 네비게이터
└── CLAUDE.md                 # Claude 작업 네비게이터
```

## 문서

| 문서 | 내용 |
| --- | --- |
| [로컬 개발 환경](./docs/local-development.md) | 역할별 실행 시나리오, 포트, 자주 쓰는 명령어 |
| [환경변수 컨벤션](./docs/environment-variables.md) | `.env` 관리 방식, 변수명 규칙, 환경별 값 |
| [API 명세](./docs/api-spec.md) | Backend 및 AI Refiner HTTP API |
| [인프라 구성](./docs/infrastructure.md) | EC2, Jenkins, 모니터링, 배포 흐름 |
| [SQL 참고 자료](./docs/sql/README.md) | DB 스키마와 계정 관련 참고 문서 |

## 환경

| 환경 | 도메인 | 배포 방식 |
| --- | --- | --- |
| dev | `https://k14f207.p.ssafy.io` | Jenkins 자동 배포 |
| prod | `https://hangyul.site` | EC2 #2 수동 배포 |

## 브랜치 전략

```text
master  ← prod 머지
prod    ← develop 머지
develop ← feature 머지
feature/<이슈번호>-<설명>
```

- `develop`, `prod`는 직접 push하지 않고 MR로만 머지합니다.
- 커밋 메시지는 `<type> : <message>` 형식을 사용합니다.
- 타입은 `feature`, `refactor`, `fix`, `docs`, `release`, `chore`를 사용합니다.

## 개발 참고

- 새 환경변수가 필요하면 `.env.example`과 관련 문서를 함께 갱신합니다.
- 작업 영역별 위치 안내는 `frontend/CLAUDE.md`, `backend/CLAUDE.md`, `ai-refiner/CLAUDE.md`를 확인합니다.
- 코드 작성 규칙은 `.claude/rules/*.md`에 정리되어 있습니다.
