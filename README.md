# k14f207

SSAFY 14기 자율 프로젝트 (S14P31F207).

## 빠른 시작

처음 셋업 → [로컬 개발 환경 가이드](./docs/local-development.md)

## 문서

- [로컬 개발 환경](./docs/local-development.md) — 시나리오별 실행 방법
- [환경변수 컨벤션](./docs/environment-variables.md) — `.env` 파일 관리, 보안 정책
- [인프라 구성](./docs/infrastructure.md) — EC2, CI/CD, 모니터링

## 프로젝트 구조
k14f207/
├── backend/                       # Spring Boot (Java 21 + Gradle)
├── frontend/                      # React + Vite
├── ai-refiner/                    # FastAPI (Python 3.11)
├── nginx/                         # Nginx 리버스 프록시
│   └── conf.d/
│       ├── default.dev.conf
│       └── default.prod.conf
├── monitoring/                    # 모니터링 스택 (EC2 #1 전용)
├── docker-compose.yml             # 공통 베이스
├── docker-compose.local.yml       # 로컬 개발
├── docker-compose.dev.yml         # 개발 서버 (EC2 #1)
├── docker-compose.prod.yml        # 운영 서버 (EC2 #2)
├── Jenkinsfile                    # CI/CD 파이프라인
└── .env.example                   # 환경변수 템플릿

## 기술 스택

- **Backend**: Spring Boot 3.5, Java 21, PostgreSQL, Redis, Spring Kafka
- **Frontend**: React 19, Vite, TypeScript
- **AI 처리**: FastAPI (Python 3.11), Apache Kafka
- **인프라**: AWS EC2, Docker Compose, Nginx, Let's Encrypt
- **CI/CD**: Jenkins (Multibranch Pipeline), GitLab Webhook
- **모니터링**: Prometheus, Grafana, node_exporter, cAdvisor
- **알림**: Mattermost (CI/CD, MR), AWS CloudWatch (서버)

## 브랜치 전략
master  ← prod 머지 (프로젝트 종료 시점)
prod    ← develop 머지 (운영 배포)
develop ← feature 머지 (자동 dev 배포)
feature/<이슈번호>-<설명>

- `develop`, `prod`는 직접 push 금지 (MR로만 머지)
- 커밋 메시지: `<type> : <message>` (소문자, 예: `feature : oauth2 추가`)
- 타입: `feature`, `refactor`, `fix`, `docs`, `release`, `chore`

## 환경

| 환경 | 도메인 | 배포 방식 |
|---|---|---|
| dev | https://k14f207.p.ssafy.io | Jenkins 자동 |
| prod | https://hangyul.site | 수동 (EC2 #2 SSH) |