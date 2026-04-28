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
├── CLAUDE.md                       # 전체 프로젝트 네비게이터 (이 문서)
├── .claude/
│   └── rules/
│       ├── frontend.md             # 프런트엔드 공통 개발 규칙
│       ├── backend.md              # 백엔드 공통 개발 규칙
│       └── ai.md                   # AI 서버 공통 개발 규칙
├── docs/
│   ├── requirements.md             # 요구사항 및 기능 명세
│   └── sql/
│       ├── README.md               # SQL 참고 자료 안내 (실행용 아님)
│       └── schema.sql              # 스키마 참고용 SQL (사용자 직접 추가/관리)
├── frontend/                       # React 19 기반 프런트엔드
│   └── CLAUDE.md
├── backend/                        # Spring Boot 3.5.13 / Java 21 기반 백엔드
│   ├── CLAUDE.md
│   └── src/main/java/com/ssafy/k14f207/backend/
│       ├── management/             # 어르신/보호자/프로그램 관리
│       │   └── CLAUDE.md
│       ├── records/                # 돌봄기록/엑셀/AI 정제 요청/편집·승인
│       │   └── CLAUDE.md
│       ├── nursing/                # 간호사 근무/라운딩 일정 관리
│       │   └── CLAUDE.md
│       ├── auth/                   # 인증/인가
│       │   └── CLAUDE.md
│       ├── notif/                  # 알림톡 발송/이력
│       │   └── CLAUDE.md
│       ├── portal/                 # 보호자 상세페이지
│       │   └── CLAUDE.md
│       └── global/                 # 공통 설정/응답/예외/Kafka/감사로그
│           └── CLAUDE.md
└── ai-refiner/                     # FastAPI 기반 AI 정제 워커
    └── CLAUDE.md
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
3. **작업 영역 문서 확인** → `frontend/CLAUDE.md`, `backend/CLAUDE.md`, `ai-refiner/CLAUDE.md`
4. **백엔드 작업의 경우** → `backend/CLAUDE.md`에서 도메인 위치를 파악하고 해당 도메인 `CLAUDE.md` 추가 확인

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
- 작업 대상 도메인의 `CLAUDE.md`

작업 대상 도메인 위치는 `backend/CLAUDE.md`에서 안내한다.

### 5-3. AI 정제 워커 작업

- `docs/requirements.md`
- `.claude/rules/ai.md`
- `ai-refiner/CLAUDE.md`

### 5-4. 영역 간 연결 작업

현재 작업이 다른 영역과 연결되는 경우 해당 영역 문서도 함께 확인한다.
예: 백엔드 API 변경이 프런트엔드 화면에 영향을 주는 경우 `frontend/CLAUDE.md`도 함께 확인한다.

---

## 6. 보안 및 개인정보 최상위 주의사항

이 서비스는 어르신/보호자/돌봄 기록 등 민감정보를 다룬다.
세부 정책과 구현 기준은 각 영역 문서와 `docs/requirements.md`에서 다루며,
이 문서에는 모든 작업에서 지켜야 할 최상위 원칙만 둔다.

- 보호자에게 노출되는 데이터는 권한 검증과 공개 기준을 통과한 데이터로만 제한한다.
- 보호자 인증은 카카오 OAuth2를 사용하며, 휴대폰 뒷자리 기반 인증은 사용하지 않는다.
- 주요 사용자 행위와 시스템 변경 이력은 감사 로그로 남긴다.
- 데이터 보존 기간과 파기 기준을 적용한다.
- 어떤 작업에서도 미확정 정책을 확정 정책처럼 구현하지 않는다.

---

## 7. 이 문서의 수정 기준

이 문서는 다음 경우에만 수정한다.

- 전체 프로젝트의 폴더 구조가 바뀔 때
- 작업 영역(프런트엔드/백엔드/AI 서버) 구분이 바뀔 때
- 문서 참조 방식이 바뀔 때

세부 구현 규칙, 도메인별 책임, 공통 개발 규칙은 이 문서에 적지 않는다.
