/**
 * 백엔드 API path 중앙 관리.
 * 각 도메인별 path를 객체 트리로 묶어 import해서 사용한다.
 *
 * 사용 예
 *   import { API_PATHS } from "../lib/api-paths";
 *   await apiFetch(API_PATHS.auth.login, { ... });
 *   await apiFetch(API_PATHS.records.refine(recordId));
 */
export const API_PATHS = {
  auth: {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    reissue: "/api/auth/reissue",
  },
  user: {
    me: "/api/user/me",
  },
} as const;
