import { API_PATHS } from "./api-paths";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
const GUARDIAN_OAUTH_ATTEMPT_KEY = "hangyeol:guardian-oauth-attempt";

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  retryOnUnauthorized?: boolean;
};

export class ApiError extends Error {
  status: number;
  body: string;

  constructor(status: number, body: string) {
    super(body || `API request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export function buildKakaoOAuthLoginUrl(redirectUri: string) {
  return `${API_BASE_URL}/api/oauth2/authorization/kakao?redirect_uri=${encodeURIComponent(redirectUri)}`;
}

function resolveApiUrl(path: string) {
  if (/^https?:\/\//.test(path)) {
    return path;
  }

  return `${API_BASE_URL}${path}`;
}

function isGuardianPath(pathname: string) {
  return pathname.startsWith("/guardian");
}

function getGuardianOAuthAttemptKey() {
  const { origin, pathname, search } = window.location;
  return `${GUARDIAN_OAUTH_ATTEMPT_KEY}:${origin}${pathname}${search}`;
}

function hasGuardianOAuthAttempted() {
  try {
    return sessionStorage.getItem(getGuardianOAuthAttemptKey()) === "1";
  } catch {
    return false;
  }
}

function markGuardianOAuthAttempt() {
  try {
    sessionStorage.setItem(getGuardianOAuthAttemptKey(), "1");
  } catch {
    // sessionStorage가 막힌 브라우저에서는 리다이렉트 자체만 진행한다.
  }
}

function clearGuardianOAuthAttempt() {
  if (!isGuardianPath(window.location.pathname)) return;
  try {
    sessionStorage.removeItem(getGuardianOAuthAttemptKey());
  } catch {
    // no-op
  }
}

function resolveLoginRedirect() {
  const { pathname, search } = window.location;
  if (isGuardianPath(pathname)) {
    return buildKakaoOAuthLoginUrl(`${window.location.origin}${pathname}${search}`);
  }
  return "/admin/login";
}

function logApiResult(method: string, url: string, status: number) {
  if (!import.meta.env.DEV) return;
  console.info(`[api] ${method} ${url} -> ${status}`);
}

function logApiError(method: string, url: string, error: unknown) {
  if (!import.meta.env.DEV) return;
  console.error(`[api] ${method} ${url} failed`, error);
}

function getFallbackErrorMessage(status: number) {
  if ([502, 503, 504].includes(status)) {
    return "서버가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요.";
  }
  if (status >= 500) {
    return "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
  }
  return "";
}

function looksLikeHtmlError(text: string, contentType: string | null) {
  const normalizedContentType = contentType?.toLowerCase() ?? "";
  const trimmed = text.trim().toLowerCase();
  return (
    normalizedContentType.includes("text/html") ||
    trimmed.startsWith("<!doctype html") ||
    trimmed.startsWith("<html") ||
    trimmed.includes("<body")
  );
}

async function parseErrorBody(response: Response) {
  try {
    const text = await response.text();
    const fallbackMessage = getFallbackErrorMessage(response.status);
    if (!text) return fallbackMessage;
    try {
      const json = JSON.parse(text);
      if (json && typeof json === "object" && typeof json.message === "string") {
        return json.message;
      }
    } catch {
      // 평문 응답이거나 JSON 파싱 실패 — 원문 그대로 반환
    }

    if (looksLikeHtmlError(text, response.headers.get("content-type"))) {
      return fallbackMessage || `요청 처리 중 오류가 발생했습니다. (${response.status})`;
    }

    return text;
  } catch {
    return getFallbackErrorMessage(response.status);
  }
}

export async function apiFetch(path: string, options: ApiFetchOptions = {}) {
  const { retryOnUnauthorized = true, headers, body, ...requestOptions } = options;
  const isJsonBody = body !== undefined && typeof body !== "string" && !(body instanceof FormData);
  const requestHeaders = new Headers(headers);
  const method = requestOptions.method ?? "GET";
  const url = resolveApiUrl(path);

  if (isJsonBody && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...requestOptions,
      body: isJsonBody ? JSON.stringify(body) : (body as BodyInit | null | undefined),
      headers: requestHeaders,
      credentials: "include",
    });
  } catch (error) {
    logApiError(method, url, error);
    throw error;
  }

  logApiResult(method, url, response.status);

  if (response.status === 401 && retryOnUnauthorized) {
    const reissueUrl = resolveApiUrl(API_PATHS.auth.reissue);
    const reissueResponse = await fetch(reissueUrl, {
      method: "POST",
      credentials: "include",
    });
    logApiResult("POST", reissueUrl, reissueResponse.status);

    if (reissueResponse.ok) {
      return apiFetch(path, { ...options, retryOnUnauthorized: false });
    }

    if (isGuardianPath(window.location.pathname)) {
      if (hasGuardianOAuthAttempted()) {
        throw new ApiError(401, "보호자 인증에 실패했습니다.");
      }
      markGuardianOAuthAttempt();
    }

    window.location.href = resolveLoginRedirect();
    throw new ApiError(401, "로그인이 만료되었습니다.");
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseErrorBody(response));
  }

  clearGuardianOAuthAttempt();
  return response;
}
