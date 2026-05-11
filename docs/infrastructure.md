# 인프라 구성

## 서버 환경

| 환경 | 도메인 | EC2 | 배포 방식 |
|---|---|---|---|
| dev | https://k14f207.p.ssafy.io | EC2 #1 (SSAFY 제공) | Jenkins 자동 |
| prod | https://hangyul.site | EC2 #2 (개인 AWS) | 수동 |

## EC2 #1 (dev + 관제 서버)

### 운영 중인 스택
[EC2 #1]
├── 앱 스택 (Jenkins가 자동 관리)
│   ├── app-nginx (80, 443)
│   ├── app-frontend
│   ├── app-backend (내부 8080)
│   ├── app-postgres
│   ├── app-redis
│   ├── app-kafka
│   └── app-ai-refiner
│
├── Jenkins (8080, 단독 컨테이너)
│
└── 모니터링 스택 (~/monitoring, 수동 관리)
├── prometheus (9090)
├── grafana (3000)
├── node-exporter (127.0.0.1:9100)
└── cadvisor (127.0.0.1:8090)

### 외부 노출 포트

| 포트 | 용도 |
|---|---|
| 80, 443 | Nginx (앱) |
| 8080 | Jenkins |
| 3000 | Grafana |
| 9090 | Prometheus |
| 22 | SSH |

dev 디버깅용 포트(8081, 5432, 6379, 29092, 18000)는 모두 `127.0.0.1` 바인딩으로 EC2 내부에서만 접근 가능.

### Jenkins 자동 배포 흐름
개발자 push (feature → develop MR 머지)
↓
GitLab Webhook
↓
Jenkins Multibranch Pipeline 트리거
↓
develop 브랜치 git pull
↓
.env.dev 주입 (Jenkins Credential)
↓
docker compose down → up -d --build
↓
Mattermost 알림 (시작/성공/실패)

### Jenkinsfile 동작

- `develop` 브랜치만 실제 배포 stage 실행
- `develop`, `prod` 브랜치만 Mattermost 알림 발송
- 그 외 브랜치는 빌드 자체를 스킵

## EC2 #2 (prod 서버)

### 운영 중인 스택
[EC2 #2]
├── 앱 스택 (수동 관리)
│   ├── app-nginx (80, 443)
│   ├── app-frontend
│   ├── app-backend (내부 8080)
│   ├── app-postgres
│   ├── app-redis
│   ├── app-kafka
│   └── app-ai-refiner
│
└── 수집 대상 (EC2 #1 Prometheus가 외부에서 scrape)
├── node-exporter (9100)
└── cadvisor (8090)

### 외부 노출 포트

| 포트 | 용도 |
|---|---|
| 80, 443 | Nginx (앱) |
| 22 | SSH (특정 IP만) |
| 9100 | node-exporter (EC2 #1 IP만 허용) |
| 8090 | cadvisor (EC2 #1 IP만 허용) |

### 수동 배포 절차

```bash
ssh -i hangyul-pemkey.pem ubuntu@hangyul.site
cd ~/S14P31F207
git pull origin prod
docker compose --env-file .env.prod \
  -f docker-compose.yml -f docker-compose.prod.yml \
  up -d --build
```

### prod에 자동 배포를 안 한 이유

- EC2 #1이 SSAFY 프로젝트 종료 후 회수될 예정
- EC2 #1 IP에 의존하는 자동 배포 구조는 회수 시점에 깨짐
- 운영 환경은 수동 검증 후 배포가 더 안전

## 모니터링

### 아키텍처
[EC2 #1]                              [EC2 #2]
Grafana ←── datasource ─── Prometheus
│
├── localhost:9100 (node-exporter)
├── localhost:8090 (cadvisor)
├── 외부 → EC2 #2:9100
└── 외부 → EC2 #2:8090

EC2 #1의 Prometheus가 양쪽 서버 메트릭을 모두 수집. Grafana 한 곳에서 dev/prod 비교 가능.

### 접속

| 서비스 | URL |
|---|---|
| Grafana | http://k14f207.p.ssafy.io:3000 |
| Prometheus | http://k14f207.p.ssafy.io:9090 |

### 대시보드

| 이름 | Grafana ID |
|---|---|
| Node Exporter Full | 1860 |
| cAdvisor Exporter | 19792 |

### 모니터링 스택 관리 (EC2 #1에서)

```bash
cd ~/monitoring
docker compose up -d        # 구동
docker compose down         # 종료
docker compose ps           # 상태 확인
```

### prometheus.yml 수정 후 무중단 reload

```bash
curl -X POST http://localhost:9090/-/reload
```

### 주의사항

- 모니터링 스택은 앱 배포(Jenkins)와 무관하게 24/7 가동
- `~/monitoring/.env`에 Grafana 관리자 계정 보관 (외부 노출 금지)
- Grafana 볼륨 삭제 시 대시보드 설정 초기화

## 알림

### 채널

| 채널 | 받는 이벤트 | 출처 |
|---|---|---|
| Mattermost `ci-noti` | Jenkins 빌드 시작/성공/실패 | Jenkins |
| Mattermost `mr-noti` (또는 적용 채널) | GitLab MR 생성·업데이트·머지·코멘트 | GitLab |
| 이메일 (CloudWatch SNS) | EC2 #2 CPU/메모리/디스크 임계값 초과 | AWS CloudWatch |

### CloudWatch 알람 (EC2 #2)

| 메트릭 | 임계값 |
|---|---|
| CPU 사용률 | 80% 이상 (5분 평균) |
| 메모리 사용률 | 85% 이상 (5분 평균) |
| 디스크 사용률 | 80% 이상 (5분 평균) |

메모리·디스크 메트릭은 EC2에 설치된 CloudWatch Agent로 수집.

## SSL/TLS

### 인증서

| 도메인 | 발급처 | 만료 | 설치 위치 |
|---|---|---|---|
| k14f207.p.ssafy.io | Let's Encrypt | 2026-07-27 | `/etc/letsencrypt/live/` |
| hangyul.site | Let's Encrypt | 2026-07-28 | `/etc/letsencrypt/live/` |

### 갱신

⏳ **만료 전 자동 갱신 크론 설정 필요** (현재는 수동 갱신 상태).

## 백업

### PostgreSQL (EC2 #2)

- 매일 새벽 3시 자동 백업 (cron)
- 7일치 보관 후 자동 삭제
- 위치: `/home/ubuntu/backups/`
- 스크립트: `/home/ubuntu/backups/db_backup.sh`

### 백업 복원 절차

```bash
# 1. 백업 파일 압축 해제
gunzip < backup_파일명.sql.gz > restore.sql

# 2. PostgreSQL에 복원
docker exec -i app-postgres psql -U appuser -d appdb < restore.sql
```

## SSH 접근

### EC2 #1

- 키: `K14F207T.pem` (SSAFY 제공)
- 접속: `ssh -i K14F207T.pem ubuntu@k14f207.p.ssafy.io`

### EC2 #2

- 키: `hangyul-pemkey.pem` (개인)
- 접속: `ssh -i hangyul-pemkey.pem ubuntu@hangyul.site`
- AWS 보안 그룹의 22번은 특정 IP만 허용 (외부 접속 시 IP 추가 필요)
- fail2ban 적용 (5회 비번 틀림 시 1시간 차단)
- UFW limit 적용 (짧은 시간 다회 시도 시 30초 차단)
- 비밀번호 로그인 차단, 키 인증만 허용