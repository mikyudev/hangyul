import { apiFetch } from "./api-client";

export type LoginCredentials = {
  email: string;
  password: string;
};

export async function login(credentials: LoginCredentials) {
  await apiFetch("/api/auth/login", {
    method: "POST",
    body: credentials,
    retryOnUnauthorized: false,
  });
}

export async function logout() {
  await apiFetch("/api/auth/logout", {
    method: "POST",
    retryOnUnauthorized: false,
  });
}
