import { apiFetch } from "./api-client";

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
};

export async function login(credentials: LoginCredentials) {
  await apiFetch("/api/auth/login", {
    method: "POST",
    body: credentials,
    retryOnUnauthorized: false,
  });
}

export async function getCurrentUser() {
  const response = await apiFetch("/api/user/me");
  return response.json() as Promise<CurrentUser>;
}

export async function logout() {
  await apiFetch("/api/auth/logout", {
    method: "POST",
    retryOnUnauthorized: false,
  });
}
