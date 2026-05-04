# 프런트엔드 영역 문서

이 문서는 `frontend/` 폴더 위치 안내(WHERE)만 담는다.

- 코드 작성 컨벤션(HOW)은 `.claude/rules/frontend.md`에서 다룬다.
- 기능 명세(FR-*)는 `docs/requirements.md`에서 다룬다.

---

## 1. 프런트엔드 영역의 책임

- 시설 직원이 사용하는 관리자 화면 제공
- 보호자가 사용하는 상세 조회 화면 제공 (인증 후 접근)
- 백엔드 API 호출 및 응답 표시
- 프런트엔드 단의 진입 라우팅 및 인증/초기 설정 가드 처리

---

## 2. 폴더 구조

```text
frontend/
├── CLAUDE.md
├── index.html
├── package.json
├── vite.config.ts
├── nginx.conf
├── Dockerfile
├── postcss.config.mjs
├── default_shadcn_theme.css
├── guidelines/
│   └── Guidelines.md
└── src/
    ├── main.tsx
    ├── vite-env.d.ts           # Vite 환경 변수 및 이미지 모듈 타입 선언
    ├── styles/
    │   ├── fonts.css
    │   ├── index.css
    │   ├── tailwind.css
    │   └── theme.css
    ├── assets/                 # 이미지/SVG 등 정적 자산
    ├── imports/                # 외부 자료 임포트용 폴더
    └── app/
        ├── App.tsx             # 라우팅 진입점
        ├── components/         # 화면 단위 UI 구성 컴포넌트
        ├── pages/              # 페이지 단위 컴포넌트
        ├── hooks/              # 커스텀 훅
        └── lib/                # 공통 상태/유틸 헬퍼
```

세부 폴더 명명/계층 규칙은 `.claude/rules/frontend.md`를 따른다.

---

## 3. 라우팅 구조

라우팅은 `src/app/App.tsx`에서 진입 경로(pathname)에 따라 명시적으로 분기한다.

| 경로                     | 화면                    | 진입 조건                                        |
| ------------------------ | ----------------------- | ------------------------------------------------ |
| `/`                      | 랜딩 페이지             | 제한 없음                                        |
| `/admin/login`           | 시설 관리자 로그인      | 제한 없음                                        |
| `/admin/setup/residents` | (리다이렉트)            | `/admin/dashboard`로 리다이렉트                  |
| `/admin/setup/guardians` | (리다이렉트)            | `/admin/dashboard`로 리다이렉트                  |
| `/admin/dashboard`       | 관리자 대시보드         | 인증 필요                                        |
| `/admin/workflow`        | 관리자 워크플로우       | 인증 필요                                        |
| `/admin/residents`       | 어르신 관리             | 인증 필요                                        |
| `/admin/sends`           | 발송 내역               | 인증 필요                                        |
| `/admin/weekly`          | 주간 보고               | 인증 필요                                        |
| `/admin/mypage`          | 마이페이지              | 인증 필요                                        |
| `/admin/notices`         | 공지사항                | 인증 필요                                        |
| `/admin/inquiry`         | 1:1 문의(카카오톡 상담) | 인증 필요                                        |

`/admin/login`을 제외한 모든 `/admin/*` 경로는 `getCurrentUser()` 인증 확인 후 접근 가능하며, 미인증 시 `/admin/login`으로 리다이렉트된다.
보호자 화면 라우팅은 별도로 추가될 때 시설 직원 라우트와 명확히 분리해 둔다.

---

## 4. 화면 분리 기준

- 페이지 단위 컴포넌트는 `src/app/pages/`에 둔다.
- 페이지를 구성하는 하위 컴포넌트는 `src/app/components/`의 화면별 폴더(`admin-dashboard`, `admin-login`, `admin-mypage`, `admin-residents`, `admin-setup`, `admin-workflow`)에 둔다.
- `src/app/components/figma/`에는 Figma 디자인 연동용 공통 컴포넌트를 둔다.
- 랜딩 페이지를 구성하는 컴포넌트는 `src/app/components/` 직하의 컴포넌트 파일로 둔다.
- 재사용 가능한 일반 UI 컴포넌트는 `src/app/components/ui/`에 둔다.

---

## 5. 백엔드 API와 연결되는 작업 시 확인 기준

- 변경되는 API의 요청/응답 형식과 권한 정책은 `backend/CLAUDE.md`에서 작업 대상 도메인 위치를 파악한 뒤 해당 패키지의 코드에서 확인한다.
- 백엔드 코드 컨벤션(공통 응답 형식, 예외 처리 등)은 `.claude/rules/backend.md`에서 확인한다.
- 기능별 요구사항(FR-*)은 `docs/requirements.md`에서 확인한다.

---

## 6. 작성하지 않을 내용

이 문서에는 다음 내용을 적지 않는다.

- `.claude/rules/frontend.md`에 정리된 코드 컨벤션 (컴포넌트/상태관리/API 호출/인증 화면 처리/스타일링 등)
- `docs/requirements.md`에 정리된 기능 명세 (FR-*)
- 화면별 세부 구현 히스토리
- 진행 중인 컴포넌트 작업 메모
- 임시 디자인 메모
- 개인 작업 기록

---

## 7. 수정 기준

이 문서는 다음 경우에만 수정한다.

- 프런트엔드 폴더 구조가 바뀔 때
- 라우팅 구조가 바뀔 때
- 화면 분리 기준이 바뀔 때
