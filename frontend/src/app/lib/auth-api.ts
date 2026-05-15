import { apiFetch } from "./api-client";
import { API_PATHS } from "./api-paths";

export type LoginCredentials = {
  email: string;
  password: string;
};

export type CurrentUser = {
  userId: number;
  email: string;
  name: string;
  nickname?: string | null;
  profileImageUrl?: string | null;
  provider: string;
  userType: "FACILITY" | "GUARDIAN";
};

export async function login(credentials: LoginCredentials) {
  await apiFetch(API_PATHS.auth.login, {
    method: "POST",
    body: credentials,
    retryOnUnauthorized: false,
  });
}

export async function getCurrentUser() {
  const response = await apiFetch(API_PATHS.user.me);
  return response.json() as Promise<CurrentUser>;
}

export async function getCurrentUserOrNull() {
  try {
    const response = await apiFetch(API_PATHS.user.me, { retryOnUnauthorized: false });
    return (await response.json()) as CurrentUser;
  } catch {
    return null;
  }
}

export async function updateMyProfile(nickname: string) {
  const response = await apiFetch(API_PATHS.user.me, {
    method: "PATCH",
    body: { nickname },
  });
  return response.json() as Promise<CurrentUser>;
}

export async function logout() {
  await apiFetch(API_PATHS.auth.logout, {
    method: "POST",
    retryOnUnauthorized: false,
  });
}
