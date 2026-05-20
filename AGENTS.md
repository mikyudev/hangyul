# 프로젝트 네비게이터

이 문서는 AI Agent가 가장 먼저 읽는 전체 프로젝트 네비게이터이다.
세부 구현 원칙은 직접 설명하지 않으며, 작업 영역에 맞는 문서로 안내한다.

---

## 1. 프로젝트 목적

요양기관과 보호자 간 소통을 자동화하는 서비스이다.

시설 직원이 작성한 돌봄 기록을 AI가 보호자에게 이해하기 쉬운 문장으로 정제하고,
직원 검토와 승인을 거쳐 카카오 알림톡으로 보호자에게 발송한다.
보호자는 인증 후 본인과 연결된 어르신의 상세 돌봄 정보를 조회한다.

---

## 2. 전체 폴더 구조

```text
S14P31F207/
├── AGENTS.md                       # 전체 프로젝트 네비게이터 (이 문서)
├── CLAUDE.md                       # Claude용 전체 프로젝트 네비게이터
├── .claude/
│   └── rules/
│       ├── frontend.md             # 프런트엔드 공통 개발 규칙
│       ├── backend.md              # 백엔드 공통 개발 규칙
│       └── ai.md                   # AI 서버 공통 개발 규칙
├── .gitlab/                        # GitLab 이슈/머지 리퀘스트 템플릿
├── docs/
│   ├── requirements.md             # 요구사항 및 기능 명세
│   ├── api-spec.md                 # 백엔드/AI 워커 HTTP API 명세서
│   └── sql/
│       ├── README.md               # SQL 참고 자료 안내 (실행용 아님)
│       └── schema.sql              # 스키마 참고용 SQL (사용자 직접 추가/관리)
├── exec/                           # 포팅 매뉴얼, 외부 서비스 정보, DB DDL, 시연 시나리오 산출물
├── db/                             # 데이터베이스 초기화/운영 참고 자료
├── frontend/                       # React 18.3.1 기반 프런트엔드
│   └── CLAUDE.md                   # 프런트엔드 영역 폴더 안내 (WHERE)
├── backend/                        # Spring Boot 3.5.13 / Java 21 기반 백엔드
│   ├── CLAUDE.md                   # 백엔드 영역 폴더 안내 (WHERE)
│   └── src/main/java/com/ssafy/k14f207/backend/
│       ├── management/             # 시설/어르신/보호자 기준 정보 관리
│       ├── records/                # 돌봄기록/엑셀/AI 정제/프로그램/보호자 포털 조회
│       ├── nursing/                # 간호사 일정 도메인 엔티티
│       ├── auth/                   # 인증/인가
│       ├── notif/                  # 알림톡 발송/이력
│       ├── user/                   # 시설 직원 사용자 계정
│       └── global/                 # 공통 설정/응답/예외/Security/Kafka
├── ai-refiner/                     # FastAPI 기반 AI 정제 워커
│   └── CLAUDE.md                   # AI 정제 워커 폴더 안내 (WHERE)
├── nginx/                          # Nginx 리버스 프록시 설정
├── monitoring/                     # Prometheus/Grafana 모니터링 구성
├── docker-compose*.yml             # 로컬/개발/운영/테스트 Docker Compose 구성
└── Jenkinsfile                     # Jenkins CI/CD 파이프라인
```

---

## 3. 작업 영역별 큰 책임

| 영역 | 큰 책임 |
| --- | --- |
| Frontend | 시설 직원/보호자 화면, 라우팅, 상태관리, 백엔드 API 호출 |
| Backend | 도메인 비즈니스 로직, 데이터 영속성, 인증/인가, 외부 연동, AI 정제 요청 발행 |
| AI Server (`ai-refiner`) | 돌봄 기록 원문을 LLM으로 정제, Kafka 기반 요청 수신 및 결과 발행 |

---

## 4. 문서 참조 순서

AI Agent와 팀원은 작업 시 작업 영역에 필요한 문서만 선택적으로 확인한다.
모든 문서를 항상 읽는 것이 아니라 현재 작업 범위에 맞는 문서를 우선 본다.

기본 참조 순서는 다음과 같다.

1. **요구사항 확인** → `docs/requirements.md`
2. **기술별 공통 규칙 확인** → 작업 영역에 맞는 `.claude/rules/*.md`
3. **작업 영역 문서 확인** → 작업 영역에 해당하는 `frontend/CLAUDE.md`, `backend/CLAUDE.md`, `ai-refiner/CLAUDE.md` 중 하나에서 폴더 위치를 파악한다 (백엔드 작업은 도메인 위치까지 확인)

---

## 5. 작업 영역별 참조 문서

### 5-1. 프런트엔드 작업

- `docs/requirements.md`
- `.claude/rules/frontend.md`
- `frontend/CLAUDE.md`

### 5-2. 백엔드 작업

- `docs/requirements.md`
- `.claude/rules/backend.md`
- `backend/CLAUDE.md`

도메인 위치, 도메인 간 의존 방향, 작업 유형별 진입 패키지는 `backend/CLAUDE.md`에서 안내한다.

### 5-3. AI 정제 워커 작업

- `docs/requirements.md`
- `.claude/rules/ai.md`
- `ai-refiner/CLAUDE.md`

### 5-4. 영역 간 연결 작업

현재 작업이 다른 영역과 연결되는 경우 해당 영역 문서도 함께 확인한다.
예: 백엔드 API 변경이 프런트엔드 화면에 영향을 주는 경우 `frontend/CLAUDE.md`도 함께 확인한다.

---

## 6. 문서 갱신 원칙

이 프로젝트의 최상단 `AGENTS.md`, 모든 `CLAUDE.md`, `docs/requirements.md`는 고정 문서가 아니라 AI Agent와 팀원이 함께 관리하는 작업 기준 문서이며, 요구사항·구조·책임·규칙이 바뀌면 AI Agent가 갱신한다.

### 작업 완료 조건

코드 수정만으로 작업을 완료로 보지 않는다. Codex는 코드 수정 후 다음 문서들에 갱신이 필요한 변경이 발생했는지 점검해야 한다.

점검 대상 문서:

- 최상단 `AGENTS.md`, 모든 `CLAUDE.md` (최상단, `frontend/`, `backend/`, `ai-refiner/`)와 `.claude/rules/*.md`는 각 문서의 수정 기준에 해당하는 변경이 있었는지 점검한다.
- `docs/requirements.md`는 문서 관리 원칙에 따라 점검한다. 

점검 결과 처리:

- 해당하는 경우: 관련 문서를 함께 수정한다.
- 해당하지 않는 경우: 최종 응답에 어느 점검 기준에도 해당하지 않음을 짧게 명시한다 (점검 대상 문서 모두 포함).

위 점검을 마친 뒤에만 작업 완료로 간주한다.

---

## 7. 이 문서의 수정 기준

이 문서는 다음 경우에만 수정한다.

- 전체 프로젝트의 폴더 구조가 바뀔 때
- 작업 영역(프런트엔드/백엔드/AI 서버) 구분이 바뀔 때
- 문서 참조 방식이 바뀔 때

세부 구현 규칙, 도메인별 책임, 공통 개발 규칙은 이 문서에 적지 않는다.
