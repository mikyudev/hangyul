# 외부 서비스 정보

## 1. 문서 목적

이 문서는 한결 프로젝트가 사용하는 외부 서비스의 가입/설정/활용 정보를 정리한다.

저장소 확인 결과 Photon Cloud는 사용하지 않았다. 게임/실시간 멀티플레이용 Photon SDK, 설정 파일, API 키, 패키지 의존성 모두 발견되지 않았다.

---

## 2. 외부 서비스 요약

| 서비스 | 사용 여부 | 용도 | 설정 위치 |
| --- | --- | --- | --- |
| Kakao Developers | 사용 | 보호자 OAuth2 인증, 카카오 사용자 식별/전화번호 동의 | `backend/src/main/resources/application.yaml`, `.env.*` |
| Solapi | 사용 | 카카오 알림톡 발송, 즉시/예약 발송 요청 | `backend/src/main/resources/application.yaml`, `.env.*` |
| SSAFY GMS | 사용 | OpenAI 호환 LLM API 호출 | `ai-refiner/app/core/config.py`, `.env.*` |
| AWS S3 | 사용 | 프로그램/개인 사진 파일 저장 및 presigned URL | `backend/src/main/resources/application.yaml`, `.env.*` |
| AWS EC2 | 사용 | dev/prod 서버 운영 | 인프라 운영 계정 |
| AWS CloudWatch | 사용 | prod EC2 CPU/메모리/디스크 알람 | AWS 콘솔 |
| GitLab | 사용 | 소스 저장소, MR, Webhook | GitLab 프로젝트 |
| Jenkins | 사용 | dev 자동 배포 | `Jenkinsfile` |
| Mattermost | 사용 | Jenkins 빌드 알림, MR 알림 | Jenkins Credential, GitLab Integration |
| Let's Encrypt | 사용 | dev/prod HTTPS 인증서 | EC2 `/etc/letsencrypt/live/` |
| Prometheus/Grafana | 사용 | 서버/컨테이너 모니터링 | `monitoring/` |
| Photon Cloud | 미사용 | 해당 없음 | 해당 없음 |

---

## 3. Kakao Developers

### 3-1. 사용 목적

보호자는 별도 앱 설치 없이 카카오 인증을 거쳐 본인과 연결된 어르신의 상세 돌봄 정보를 조회한다.

사용 기능:

| 기능 | 내용 |
| --- | --- |
| OAuth2 Authorization Code | 보호자 카카오 로그인 |
| 사용자 정보 조회 | 카카오 식별자, 이름, 전화번호, 이메일, 프로필 정보 조회 |
| 보호자 자동 연결 | 카카오에서 받은 이름/전화번호를 기존 보호자 기준 정보와 매칭 |

### 3-2. 콘솔

```text
https://developers.kakao.com
```

### 3-3. 필요한 앱 설정

Kakao Developers에서 앱을 생성하고 다음 설정을 활성화한다.

| 항목 | 설정 |
| --- | --- |
| 플랫폼 | Web |
| 사이트 도메인(dev) | `https://k14f207.p.ssafy.io` |
| 사이트 도메인(prod) | `https://hangyul.site` |
| Redirect URI(dev) | `https://k14f207.p.ssafy.io/api/oauth2/callback/kakao` |
| Redirect URI(prod) | `https://hangyul.site/api/oauth2/callback/kakao` |
| Redirect URI(local) | `http://localhost:8080/api/oauth2/callback/kakao` |
| Client Secret | 활성화 |

동의 항목:

| Scope | 용도 |
| --- | --- |
| `name` | 보호자 이름 매칭 |
| `phone_number` | 보호자 전화번호 매칭 |
| `account_email` | 사용자 계정 정보 |
| `profile_nickname` | 프로필 표시 |
| `profile_image` | 프로필 이미지 |

### 3-4. 프로젝트 설정

백엔드 설정 위치:

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          kakao:
            client-id: ${OAUTH2_CLIENT_ID}
            client-secret: ${OAUTH2_CLIENT_SECRET}
            redirect-uri: ${OAUTH2_REDIRECT_URI}
            authorization-grant-type: authorization_code
            client-authentication-method: client_secret_post
            scope:
              - name
              - phone_number
              - account_email
              - profile_nickname
              - profile_image
        provider:
          kakao:
            authorization-uri: https://kauth.kakao.com/oauth/authorize
            token-uri: https://kauth.kakao.com/oauth/token
            user-info-uri: https://kapi.kakao.com/v2/user/me
            user-name-attribute: id
```

환경변수:

| 변수 | 설명 |
| --- | --- |
| `OAUTH2_CLIENT_ID` | Kakao REST API 키 |
| `OAUTH2_CLIENT_SECRET` | Kakao Client Secret |
| `OAUTH2_REDIRECT_URI` | 환경별 callback URI |

현재 사용값:

| 환경 | Redirect URI |
| --- | --- |
| dev | `https://k14f207.p.ssafy.io/api/oauth2/callback/kakao` |
| prod | `https://hangyul.site/api/oauth2/callback/kakao` |

### 3-5. 검증 방법

1. 보호자 상세 링크 또는 보호자 페이지 진입
2. 백엔드 OAuth 시작 URL 호출

```text
/api/oauth2/authorization/kakao?redirect_uri={프런트엔드_복귀_URL}
```

3. 카카오 동의 화면 확인
4. callback 후 access token/refresh token cookie 발급 확인
5. 보호자와 어르신 연결 여부 확인

---

## 4. Solapi 카카오 알림톡

### 4-1. 사용 목적

시설 직원이 검토/승인한 돌봄 기록을 보호자에게 카카오 알림톡으로 발송한다.

사용 기능:

| 기능 | 내용 |
| --- | --- |
| 알림톡 즉시 발송 | 검토 완료 후 즉시 발송 |
| 알림톡 예약 발송 | 사용자가 선택한 예약 시각으로 발송 요청 |
| 발송 이력 저장 | Solapi group/message id와 발송 상태 저장 |
| 상세 링크 포함 | 보호자가 클릭할 상세보기 링크 제공 |

### 4-2. 콘솔

```text
https://solapi.com
```

### 4-3. 가입 및 설정 절차

1. Solapi 계정 생성
2. 발신번호 등록 및 인증
3. 카카오 채널 또는 PF 연동
4. 알림톡 템플릿 등록
5. 템플릿 검수 완료
6. API Key/API Secret 발급
7. `.env.dev`, `.env.prod`에 값 입력

### 4-4. 프로젝트 환경변수

| 변수 | 설명 |
| --- | --- |
| `SOLAPI_API_KEY` | Solapi API Key |
| `SOLAPI_API_SECRET` | Solapi API Secret |
| `SOLAPI_SENDER_PHONE` | 발신번호 |
| `SOLAPI_PF_ID` | 카카오 PF ID |
| `SOLAPI_TEMPLATE_ID` | 알림톡 템플릿 ID |
| `SOLAPI_TEMPLATE_CODE` | 내부 템플릿 코드, 현재 `TPL-A` |
| `SOLAPI_DETAIL_LINK_HOST` | 상세보기 링크 host |
| `SOLAPI_ENDPOINT` | send-many API endpoint |
| `SOLAPI_CONNECT_TIMEOUT_MS` | 연결 타임아웃 |
| `SOLAPI_READ_TIMEOUT_MS` | 응답 타임아웃 |

현재 공통 설정:

| 항목 | 값 |
| --- | --- |
| API endpoint | `https://api.solapi.com/messages/v4/send-many/detail` |
| 발신번호 | `01047639397` |
| 템플릿 코드 | `TPL-A` |
| connect timeout | `5000ms` |
| read timeout | `10000ms` |

환경별 상세 링크 host:

| 환경 | host |
| --- | --- |
| dev | `k14f207.p.ssafy.io` |
| prod | `hangyul.site` |

### 4-5. 코드 위치

| 파일 | 역할 |
| --- | --- |
| `backend/src/main/java/.../notif/config/SolapiProperties.java` | Solapi 프로퍼티 바인딩 |
| `backend/src/main/java/.../notif/config/SolapiRestClientConfig.java` | RestClient 설정 |
| `backend/src/main/java/.../notif/service/SolapiAuthHeaderBuilder.java` | HMAC 인증 헤더 생성 |
| `backend/src/main/java/.../notif/service/SolapiClient.java` | Solapi HTTP 호출 |
| `backend/src/main/java/.../notif/service/NotifSendService.java` | 발송 대상/메시지 생성 |
| `backend/src/main/java/.../notif/service/NotifSendOrchestrator.java` | 발송 오케스트레이션 |

### 4-6. 검증 방법

1. 보호자 동의 상태가 `CONSENTED`인지 확인
2. 정제 기록이 `APPROVED` 상태인지 확인
3. `POST /api/notif/send` 요청
4. `notification` 테이블의 `status`, `sent_at`, `scheduled_at`, `solapi_group_id`, `solapi_message_id` 확인
5. 실제 보호자 카카오톡 수신 확인

주의:

- `SOLAPI_DETAIL_LINK_HOST`가 비어 있으면 상세 링크 생성에서 실패한다.
- Solapi API 전체 호출이 실패하면 발송 대상 알림 상태가 `FAILED`로 전이될 수 있다.
- 예약 발송은 Solapi API에 예약 시간을 함께 전달하고, 내부 상태는 `SCHEDULED`로 저장한다.

---

## 5. SSAFY GMS

### 5-1. 사용 목적

AI Refiner가 돌봄 기록 원문을 보호자 친화적인 문장으로 정제할 때 OpenAI 호환 API 형태의 SSAFY GMS를 호출한다.

### 5-2. 엔드포인트

```text
https://gms.ssafy.io/gmsapi/api.openai.com/v1
```

### 5-3. 프로젝트 환경변수

| 변수 | 설명 |
| --- | --- |
| `LLM_PROVIDER` | LLM 제공자, 현재 `gms` |
| `LLM_MODEL` | 모델명, 현재 `gpt-5-mini` |
| `GMS_BASE_URL` | GMS OpenAI 호환 API base URL |
| `GMS_KEY` | SSAFY GMS 발급 키 |
| `LLM_TIMEOUT_SECONDS` | LLM 호출 타임아웃, 현재 `30` |
| `LLM_MAX_RETRIES` | 실패 재시도 횟수, 현재 `2` |
| `LLM_RETRY_BACKOFF_SECONDS` | 재시도 간격, 현재 `2` |
| `LLM_CONCURRENCY` | 동시 LLM 호출 수, 현재 `8` |

### 5-4. 코드 위치

| 파일 | 역할 |
| --- | --- |
| `ai-refiner/app/core/config.py` | 환경변수 검증 |
| `ai-refiner/app/llm/gms_client.py` | GMS HTTP client |
| `ai-refiner/app/llm/prompts.py` | 정제 프롬프트 |
| `ai-refiner/app/services/refine_service.py` | 정제 서비스 |
| `ai-refiner/app/workers/refine_worker.py` | Kafka 메시지 처리와 LLM 호출 |

### 5-5. 검증 방법

AI 서버 헬스 체크:

```bash
curl http://127.0.0.1:18000/healthz
```

응답 예:

```json
{
  "status": "ok",
  "app_name": "ai-refiner",
  "kafka_enabled": true,
  "llm_provider": "gms"
}
```

주의:

- `LLM_PROVIDER=gms`일 때 `GMS_KEY`가 비어 있거나 `change-me`이면 AI 워커 시작 시 실패한다.
- Kafka가 켜진 상태에서는 `refine-request` 토픽 수신과 `refine-result` 토픽 발행이 모두 가능해야 한다.

---

## 6. AWS S3

### 6-1. 사용 목적

프로그램 사진 및 개인 사진을 저장하고, 보호자/관리자 화면에서 접근 가능한 presigned URL을 제공한다.

### 6-2. 프로젝트 환경변수

| 변수 | 설명 |
| --- | --- |
| `S3_ENABLED` | S3 사용 여부 |
| `AWS_ACCESS_KEY_ID` | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key |
| `AWS_REGION` | 리전, 현재 `ap-northeast-2` |
| `AWS_S3_BUCKET` | 버킷명 |
| `AWS_S3_PREFIX` | 환경별 prefix, dev는 `dev/`, prod는 `prod/` |
| `AWS_S3_PRESIGN_TTL_SECONDS` | presigned URL TTL, 현재 `900` |
| `AWS_S3_ENDPOINT` | 별도 endpoint, 현재 빈 값 |

현재 버킷:

```text
hangyul-files-531728396879-ap-northeast-2-an
```

### 6-3. 권장 IAM 권한

최소 권한 기준:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::hangyul-files-531728396879-ap-northeast-2-an/dev/*",
        "arn:aws:s3:::hangyul-files-531728396879-ap-northeast-2-an/prod/*"
      ]
    }
  ]
}
```

실제 운영에서는 dev/prod access key를 분리하고 prefix별 권한을 더 좁히는 것이 안전하다.

### 6-4. 코드 위치

| 파일 | 역할 |
| --- | --- |
| `backend/src/main/java/.../global/storage/S3StorageProperties.java` | S3 프로퍼티 |
| `backend/src/main/java/.../global/storage/S3StorageConfig.java` | S3Client/S3Presigner 설정 |
| `backend/src/main/java/.../global/storage/S3ObjectStorageService.java` | 업로드/삭제/presign |
| `backend/src/main/java/.../global/storage/DisabledObjectStorageService.java` | S3 비활성화 시 대체 구현 |

### 6-5. 검증 방법

1. 프로그램 사진 업로드 API 호출
2. S3 bucket의 `dev/` 또는 `prod/` prefix 하위에 object 생성 확인
3. DB의 `program_photo.photo_url` 또는 `personal_photo.photo_url` 확인
4. 보호자 상세 화면에서 이미지 렌더링 확인

주의:

- Root Nginx 사진 업로드 경로는 `client_max_body_size 100M`로 별도 확장되어 있다.
- `app.s3.prefix`가 비어 있으면 S3 저장 서비스에서 예외가 발생한다.

---

## 7. GitLab

### 7-1. 사용 목적

소스 저장소, 브랜치 전략, MR, Jenkins Webhook 트리거에 사용한다.

저장소:

```text
https://lab.ssafy.com/s14-final/S14P31F207.git
```

브랜치 전략:

| 브랜치 | 역할 |
| --- | --- |
| `master` | 프로젝트 종료 시점 최종 머지 |
| `prod` | 운영 배포 기준 |
| `develop` | dev 자동 배포 기준 |
| `feature/*` | 기능 개발 |

규칙:

- `develop`, `prod`는 직접 push하지 않고 MR로 머지한다.
- `develop`에 머지되면 Jenkins dev 자동 배포가 트리거된다.

### 7-2. Webhook

GitLab Webhook은 Jenkins Multibranch Pipeline을 트리거한다.

필요 이벤트:

| 이벤트 | 용도 |
| --- | --- |
| Push events | `develop` 변경 감지 |
| Merge request events | MR 알림 및 품질 관리 |

---

## 8. Jenkins

### 8-1. 사용 목적

dev 환경 자동 빌드/배포에 사용한다.

Jenkinsfile 기준:

| 항목 | 값 |
| --- | --- |
| Compose project | `s14p31f207` |
| env 파일명 | `.env.dev` |
| 실제 배포 브랜치 | `develop` |
| 알림 브랜치 | `develop`, `prod` |

### 8-2. 필요한 Credential

| Credential ID | 타입 | 용도 |
| --- | --- | --- |
| `env-dev` | Secret file | `.env.dev` 주입 |
| `mattermost-webhook-url` | Secret text | 빌드 알림 전송 |

### 8-3. Pipeline 주요 stage

| stage | 조건 | 역할 |
| --- | --- | --- |
| Notify Start | `develop`, `prod` | Mattermost 시작 알림 |
| Checkout | `develop`, `prod` | SCM checkout |
| Prepare Env File | `develop` | Jenkins credential을 `.env.dev`로 복사 |
| Build & Deploy (dev) | `develop` | Compose down/up build |
| Cleanup | `develop`, `prod` | Docker image prune |

주의:

- Jenkinsfile에는 prod 자동 배포 stage가 없다.
- `.env.dev`는 빌드 종료 후 삭제된다.

---

## 9. Mattermost

### 9-1. 사용 목적

CI/CD 결과와 GitLab MR 이벤트 알림에 사용한다.

| 채널 | 이벤트 | 출처 |
| --- | --- | --- |
| `ci-noti` | Jenkins 빌드 시작/성공/실패 | Jenkins |
| `mr-noti` 또는 설정 채널 | MR 생성/업데이트/머지/코멘트 | GitLab |

Jenkins에서는 `mattermost-webhook-url` credential을 통해 webhook endpoint를 주입한다.

---

## 10. AWS EC2 및 CloudWatch

### 10-1. EC2

| 환경 | 도메인 | 서버 |
| --- | --- | --- |
| dev | `k14f207.p.ssafy.io` | EC2 #1, SSAFY 제공 |
| prod | `hangyul.site` | EC2 #2, 개인 AWS |

외부 노출:

| 환경 | 외부 포트 |
| --- | --- |
| dev | 80, 443, 8080(Jenkins), 3000(Grafana), 9090(Prometheus), 22 |
| prod | 80, 443, 22, 9100(node-exporter 제한), 8090(cAdvisor 제한) |

### 10-2. CloudWatch

prod EC2의 서버 자원 알림에 사용한다.

| 메트릭 | 임계값 |
| --- | --- |
| CPU 사용률 | 80% 이상, 5분 평균 |
| 메모리 사용률 | 85% 이상, 5분 평균 |
| 디스크 사용률 | 80% 이상, 5분 평균 |

메모리와 디스크 메트릭은 CloudWatch Agent 설치가 필요하다.

---

## 11. Let's Encrypt

### 11-1. 사용 목적

dev/prod HTTPS 인증서 발급에 사용한다.

| 도메인 | 인증서 위치 |
| --- | --- |
| `k14f207.p.ssafy.io` | `/etc/letsencrypt/live/k14f207.p.ssafy.io/` |
| `hangyul.site` | `/etc/letsencrypt/live/hangyul.site/` |

Nginx 컨테이너는 `/etc/letsencrypt`를 읽기 전용으로 마운트한다.

### 11-2. 갱신

현재 인프라 문서 기준으로 자동 갱신 크론 설정이 필요하다. 권장 절차:

```bash
sudo certbot renew --dry-run
sudo systemctl list-timers | grep certbot
```

Docker Nginx가 443 포트를 점유 중이면 standalone 방식 갱신이 실패할 수 있으므로 webroot 방식 또는 일시 중지 절차를 사전에 정해야 한다.

---

## 12. Prometheus/Grafana

### 12-1. 사용 목적

서버 및 컨테이너 리소스 모니터링에 사용한다.

| 서비스 | 이미지 | 포트 |
| --- | --- | --- |
| Prometheus | `prom/prometheus:v2.55.1` | 9090 |
| Grafana | `grafana/grafana:11.3.0` | 3000 |
| node-exporter | `prom/node-exporter:v1.8.2` | 9100 |
| cAdvisor | `gcr.io/cadvisor/cadvisor:v0.49.1` | 8090 |

### 12-2. 설정 파일

| 파일 | 역할 |
| --- | --- |
| `monitoring/docker-compose.yml` | 모니터링 스택 |
| `monitoring/prometheus/prometheus.yml` | scrape 설정 |
| `monitoring/grafana/provisioning/datasources/prometheus.yml` | Grafana datasource |

### 12-3. Grafana 관리자 계정

모니터링 스택의 `.env`에 다음 값을 둔다.

| 변수 | 설명 |
| --- | --- |
| `GF_SECURITY_ADMIN_USER` | Grafana 관리자 ID |
| `GF_SECURITY_ADMIN_PASSWORD` | Grafana 관리자 비밀번호 |

주의: 루트 `.env.example`의 `GRAFANA_ADMIN_USER`, `GRAFANA_ADMIN_PASSWORD`와 실제 monitoring compose의 변수명은 다르다. 실제 monitoring compose는 `GF_SECURITY_ADMIN_USER`, `GF_SECURITY_ADMIN_PASSWORD`를 요구한다.

---

## 13. 보안 주의사항

1. `.env.dev`, `.env.prod`는 git에 커밋하지 않는다.
2. 외부 서비스 키가 노출되면 즉시 해당 콘솔에서 재발급/폐기한다.
3. prod DB에는 개인정보가 포함되므로 데이터 포함 덤프를 공유하지 않는다.
4. 알림톡 테스트는 실제 수신자 동의가 있는 번호로만 수행한다.
5. S3 access key는 최소 권한으로 발급한다.
6. Kakao OAuth 동의 항목 변경 시 검수 상태와 redirect URI를 함께 확인한다.
7. Jenkins credential은 Jenkins UI에서만 관리하고 빌드 로그에 출력하지 않는다.

