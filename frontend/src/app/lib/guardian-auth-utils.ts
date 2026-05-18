import { logout as requestLogout } from "./auth-api";
import { GUARDIAN_ROUTES } from "./guardian-routes";

export async function logoutGuardianAndRedirect() {
  try {
    await requestLogout();
  } catch {
    // 로그아웃 요청이 실패해도 보호자 화면에서는 세션 종료 흐름을 계속 진행한다.
  }
  window.location.href = GUARDIAN_ROUTES.landing;
}
